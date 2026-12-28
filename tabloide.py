"""Compositor offline de prévias de ofertas (15 produtos, 3 x 5)."""
import argparse
import base64
import csv
from dataclasses import dataclass
from datetime import date
from decimal import Decimal, InvalidOperation
import html
import json
from pathlib import Path
import re
import unicodedata
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ROWS, COLS = 3, 5
COUNT = ROWS * COLS
NS = {
    "t": "urn:oasis:names:tc:opendocument:xmlns:table:1.0",
    "o": "urn:oasis:names:tc:opendocument:xmlns:office:1.0",
    "x": "urn:oasis:names:tc:opendocument:xmlns:text:1.0",
}
T, O = "{" + NS["t"] + "}", "{" + NS["o"] + "}"
VALID_STATUS = {"missing", "candidate", "reference_only", "generated_pending", "approved"}


@dataclass(frozen=True)
class Product:
    description: str
    old_cents: int
    promo_cents: int
    ean: str = ""


def key(value):
    return " ".join(unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode().upper().split())


def money(value):
    """Normalize numeric ODS or Brazilian text to integer cents, rejecting ambiguity."""
    raw = str(value).strip().replace("R$", "").replace(" ", "")
    if "," in raw:
        if not re.fullmatch(r"(?:\d+|\d{1,3}(?:\.\d{3})+),\d{1,2}", raw):
            raise ValueError(f"Preço inválido: {value!r}")
        raw = raw.replace(".", "").replace(",", ".")
    elif not re.fullmatch(r"\d+(?:\.\d{1,2})?", raw):
        raise ValueError(f"Preço inválido: {value!r}")
    try:
        v = Decimal(raw)
    except InvalidOperation as exc:
        raise ValueError(f"Preço inválido: {value!r}") from exc
    if v <= 0 or v > Decimal("999999.99") or v * 100 != (v * 100).to_integral_value():
        raise ValueError(f"Preço fora da faixa: {value!r}")
    return int(v * 100)


def format_money(cents):
    return f"{cents // 100:,}".replace(",", ".") + f",{cents % 100:02d}"


def validate_ean(value):
    # GTIN-8, UPC-A, GTIN-13, GTIN-14; preserve leading zeros.
    if not value:
        return ""
    if not re.fullmatch(r"[0-9]{8}|[0-9]{12,14}", value):
        raise ValueError(f"EAN/GTIN inválido: {value!r}")
    total = sum(int(digit) * (3 if i % 2 == 0 else 1)
                for i, digit in enumerate(reversed(value[:-1])))
    if (10 - total % 10) % 10 != int(value[-1]):
        raise ValueError(f"Dígito verificador inválido: {value!r}")
    return value


def make_product(description, old, promo, ean=""):
    description = str(description).strip()
    if not description:
        raise ValueError("Produto sem descrição")
    before, after = money(old), money(promo)
    if after > before:
        raise ValueError(f"Preço promocional maior que anterior: {description}")
    return Product(description, before, after, validate_ean(str(ean or "").strip()))


def checked_count(rows):
    if len(rows) != COUNT:
        raise ValueError(f"São obrigatórios {COUNT} produtos; encontrados {len(rows)}. Não há truncamento.")
    return rows


def read_ods(path):
    """Adaptador do formato histórico, primeira aba/bloco DE/POR."""
    with ZipFile(path) as archive:
        info = archive.getinfo("content.xml")
        if info.file_size > 20_000_000:
            raise ValueError("Planilha excede o limite do protótipo")
        root = ET.fromstring(archive.read(info))
    sheet = root.find(".//t:table", NS)
    if sheet is None:
        raise ValueError("Aba não encontrada")
    products, heading, section, ean_col = [], "", False, None
    for row in sheet.findall("t:table-row", NS):
        cells = []
        for cell in row:
            if cell.tag not in (T + "table-cell", T + "covered-table-cell"):
                continue
            desc = " ".join("".join(p.itertext()) for p in cell.findall("x:p", NS)).strip()
            native = cell.get(O + "value")
            repeat = min(int(cell.get(T + "number-columns-repeated", "1")), 128)
            cells.extend([(desc, native)] * repeat)
            if len(cells) >= 128:
                break
        cells.extend([("", None)] * max(0, 4 - len(cells)))
        if not section:
            if key(cells[2][0]) == "DE" and key(cells[3][0]) == "POR":
                section = True
                ean_col = next((i for i, (v, _) in enumerate(cells)
                                if key(v) in ("EAN", "GTIN", "CODIGO DE BARRAS")), None)
            continue
        if key(cells[2][0]) == "DE" and key(cells[3][0]) == "POR":
            break
        desc = cells[1][0]
        old = cells[2][1] or cells[2][0]
        promo = cells[3][1] or cells[3][0]
        if not products and desc and not old and not promo:
            heading = desc
            continue
        if not desc and not old and not promo:
            if products:
                break
            continue
        if not (desc and old and promo):
            raise ValueError(f"Linha de oferta incompleta: {desc or '(sem descrição)'}")
        ean = cells[ean_col][0] if ean_col is not None and ean_col < len(cells) else ""
        products.append(make_product(desc, old, promo, ean))
    if not section:
        raise ValueError("Cabeçalho DE/POR não encontrado")
    if not heading:
        raise ValueError("Validade da seção não encontrada")
    return heading, checked_count(products)


def read_csv(path):
    with Path(path).open(encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file)
        if not {"description", "old_price", "promo_price"} <= set(reader.fieldnames or []):
            raise ValueError("CSV exige description, old_price, promo_price e EAN opcional")
        products = [make_product(row["description"], row["old_price"], row["promo_price"], row.get("ean", ""))
                    for row in reader]
    return "", checked_count(products)


def validity(heading, campaign):
    # No ano da planilha histórica, a referência visual é 2027 mas a oferta é de 2026.
    if heading:
        m = re.search(r"(\d{1,2})/(\d{1,2}).*?(\d{1,2})/(\d{1,2})", heading)
        if not m:
            raise ValueError("Datas da planilha não reconhecidas")
        if not isinstance(campaign.get("validity_year"), int):
            raise ValueError("Informe validity_year explicitamente no JSON")
        a, b, c, d = map(int, m.groups())
        year = campaign["validity_year"]
        start, end = date(year, b, a), date(year + int((d, c) < (b, a)), d, c)
    else:
        raw = campaign.get("validity", {})
        start, end = date.fromisoformat(raw["start"]), date.fromisoformat(raw["end"])
    if end < start:
        raise ValueError("Validade invertida")
    end_label = end.strftime("%d/%m de %Y")
    start_label = start.strftime("%d/%m") if start.year == end.year else start.strftime("%d/%m de %Y")
    return start, end, f"OFERTAS VÁLIDAS DE {start_label} A {end_label} OU ENQUANTO DURAREM OS ESTOQUES."


def local_file(base, relative):
    path = (base / relative).resolve()
    if not path.is_relative_to(base.resolve()) or not path.is_file():
        raise ValueError(f"Ativo não encontrado ou fora da campanha: {relative}")
    if path.stat().st_size > 25_000_000:
        raise ValueError(f"Ativo excede 25 MB: {relative}")
    return path


def data_uri(base, relative, font=False):
    raw = local_file(base, relative).read_bytes()
    if font and raw[:4] in (b"\x00\x01\x00\x00", b"OTTO"):
        kind = "font/ttf"
    elif not font and raw.startswith(b"\x89PNG\r\n\x1a\n"):
        kind = "image/png"
    elif not font and raw.startswith(b"\xff\xd8"):
        kind = "image/jpeg"
    elif not font and raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        kind = "image/webp"
    else:
        raise ValueError(f"Tipo de ativo não permitido: {relative}")
    return f"data:{kind};base64," + base64.b64encode(raw).decode("ascii")


def picture(base, item, get_uri):
    filename = item.get("file")
    if not filename:
        return '<div class="placeholder">Imagem pendente</div>', "missing", "Nenhum arquivo associado"
    try:
        src = get_uri(filename)
    except ValueError as err:
        return '<div class="placeholder">Imagem pendente</div>', "missing", str(err)
    crop = item.get("crop")
    if crop:
        # Recorte apenas via CSS, sem alterar ou gerar a fotografia original.
        x, y, w, h, sw, sh = (int(crop[k]) for k in ("x", "y", "w", "h", "width", "height"))
        if min(w, h, sw, sh) <= 0 or min(x, y) < 0 or x + w > sw or y + h > sh:
            raise ValueError("Recorte fora dos limites")
        style = f"aspect-ratio:{w}/{h};--iw:{sw/w*100:.6f}%;--ih:{sh/h*100:.6f}%;--ix:{-x/w*100:.6f}%;--iy:{-y/h*100:.6f}%"
        asset = f'<div class="crop" style="{style}"><img src="{src}" alt="Recorte provisório da referência"></div>'
    else:
        asset = f'<img src="{src}" alt="">'
    status = item.get("status", "candidate")
    if status not in VALID_STATUS:
        raise ValueError(f"Status não reconhecido: {status}")
    if status == "missing":
        return '<div class="placeholder">Imagem pendente</div>', status, "Marcada como pendente"
    return asset, status, item.get("review_note", "")


CSS = """
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:#e6e8ef;color:#151820}
body{font-family:Barlow,Arial,sans-serif}
.page{width:1049px;height:1499px;margin:0 auto;background:#10234f;position:relative;display:flex;flex-direction:column;overflow:hidden}
.hero{height:480px;flex:none;position:relative;overflow:hidden;background:#10234f;color:#f7d269}
.hero .art,.footer .art{position:absolute;width:100%;display:block;left:0}
.hero .art{top:0}
.hero .separate,.footer .separate{width:100%;height:100%;object-fit:contain;display:block}
.hero.fallback{display:grid;place-items:center;text-align:center;padding:60px;background:linear-gradient(130deg,#08142d,#243c76)}
.hero.fallback .title{font-family:Bebas,Impact,sans-serif;font-size:92px;line-height:.98;letter-spacing:2px;text-transform:uppercase}
.draft{position:absolute;z-index:2;top:12px;left:12px;padding:6px 14px;border:1px solid #dfc174;background:#0d1936;color:#fff0ad;font-size:17px;letter-spacing:.5px;border-radius:5px}
.validity{height:33px;flex:none;background:#ffe32d;text-align:center;color:#152554;font:26px/33px Bebas,Impact,sans-serif;white-space:nowrap;padding:0 10px}
.products{min-height:0;flex:1;margin:0 37px 0;background:white;border-radius:0 0 22px 22px;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));column-gap:12px;row-gap:11px;padding:8px 10px 8px}
.product{min-height:0;min-width:0;display:grid;grid-template-rows:52px minmax(0,1fr) 64px;gap:2px;padding:0 3px}
.name{font:bold italic 22px/1.03 BarlowBold,Barlow,Arial,sans-serif;text-align:center;display:flex;align-items:center;justify-content:center;overflow-wrap:anywhere}
.name.small{font-size:18px}
.photo{min-height:0;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden}
.photo>img{display:block;width:100%;height:100%;object-fit:contain}
.crop{position:relative;height:100%;max-width:100%;overflow:hidden}
.crop img{position:absolute;width:var(--iw);height:var(--ih);left:var(--ix);top:var(--iy);max-width:none}
.ref-note{position:absolute;bottom:0;left:0;right:0;background:#fff0c7;color:#704a05;text-align:center;font:14px/19px Barlow,Arial,sans-serif}
.placeholder{display:grid;place-items:center;width:90%;height:75%;border:1px dashed #9ca7b9;color:#65728a;border-radius:10px;text-align:center;font-size:17px;background:#f6f7fa}
.price{background:#16346f;color:white;border-radius:14px;padding:5px 9px 3px;font:italic 22px/1.04 BarlowItalic,Barlow,Arial,sans-serif;display:flex;flex-direction:column;justify-content:center}
.old{text-decoration:line-through}
.promo{display:flex;justify-content:space-between;align-items:baseline;gap:3px;white-space:nowrap;line-height:1}
.promo strong{color:#ffe547;font:bold italic 34px/1 BarlowBold,Barlow,Arial,sans-serif;letter-spacing:-.6px}
.promo.long strong{font-size:27px}
.footer{height:123px;flex:none;overflow:hidden;position:relative;background:#10234f;color:white;display:grid;place-items:center}
.footer.fallback{font-size:19px;text-align:center;padding:16px}
@media print{html,body{background:white}.page{margin:0;break-inside:avoid;print-color-adjust:exact;-webkit-print-color-adjust:exact}@page{size:277.55mm 396.61mm;margin:0}}
"""


def render(path, config, output):
    base = Path(config).resolve().parent
    cfg = json.loads(Path(config).read_text(encoding="utf-8"))
    campaign = cfg["campaign"]
    path = Path(path)
    if path.suffix.lower() == ".ods":
        heading, products = read_ods(path)
    elif path.suffix.lower() == ".csv":
        heading, products = read_csv(path)
    else:
        raise ValueError("Formato suportado: ODS ou CSV; XLSX pendente")
    start, end, validity_label = validity(heading, campaign)
    lookup = {key(k): v for k, v in cfg.get("products", {}).items()}
    asset_cache = {}
    def get_uri(filename, font=False):
        cache_key = (filename, font)
        if cache_key not in asset_cache:
            asset_cache[cache_key] = data_uri(base, filename, font)
        return asset_cache[cache_key]

    e = lambda s: html.escape(str(s), quote=True)
    fonts = campaign.get("fonts", {})
    font_css = ""
    for alias, family in (("regular", "Barlow"), ("bold_italic", "BarlowBold"), ("italic", "BarlowItalic"), ("headline", "Bebas")):
        if alias in fonts:
            src = get_uri(fonts[alias], True)
            font_css += f'@font-face{{font-family:{family};src:url({src}) format("truetype");font-display:block}}\n'

    draft = '<div class="draft">PRÉVIA · NÃO PUBLICAR</div>'
    ref = campaign.get("reference")
    if ref:
        if campaign.get("header_file") or campaign.get("footer_file"):
            raise ValueError("Use reference ou header_file/footer_file, não ambos")
        sw, sh, he, fs = (int(ref[k]) for k in ("width", "height", "header_end_px", "footer_start_px"))
        if not 0 < he < fs < sh or sw <= 0:
            raise ValueError("Dimensões inválidas da referência")
        src = get_uri(ref["file"])
        header_h, footer_h = 1049 * he / sw, 1049 * (sh - fs) / sw
        if header_h + footer_h > 780:
            raise ValueError("Área insuficiente para a grade 3 x 5")
        # Embed original once in CSS; display separate top and bottom crops.
        font_css += f'.hero .art,.footer .art{{background-image:url({src});background-size:1049px auto;background-repeat:no-repeat;height:100%}}'
        header = f'<header class="hero" style="height:{header_h:.3f}px"><div class="art" role="img" aria-label="Cabeçalho temático provisório"></div>{draft}</header>'
        footer = f'<footer class="footer" style="height:{footer_h:.3f}px"><div class="art" style="background-position:0 {-1049*fs/sw:.3f}px" role="img" aria-label="Rodapé provisório"></div></footer>'
    else:
        hero = campaign.get("header_file")
        foot = campaign.get("footer_file")
        header = f'<header class="hero"><img class="separate" src="{get_uri(hero)}" alt="Arte temática">{draft}</header>' if hero else f'<header class="hero fallback">{draft}<div class="title">{e(campaign["name"])}</div></header>'
        footer = f'<footer class="footer"><img class="separate" src="{get_uri(foot)}" alt="Rodapé"></footer>' if foot else '<footer class="footer fallback">Rodapé e identidade visual a aprovar</footer>'

    cards, audit = [], []
    for i, product in enumerate(products, 1):
        item = lookup.get(key(product.description), {})
        name = item.get("display_name") or product.description
        visual, status, note = picture(base, item, get_uri)
        source = item.get("origin", "Não localizada")
        generated = status == "generated_pending" or (item.get("origin_kind") == "generated")
        if status == "approved" and (not item.get("origin") or not item.get("rights_confirmed") or not item.get("reviewer")):
            status, note = "candidate", "Aprovação incompleta: origem, direitos e responsável são obrigatórios"
        review = '<div class="ref-note">Origem a validar</div>' if status == "reference_only" else ('<div class="ref-note">Imagem gerada por IA</div>' if generated else "")
        old, promo = format_money(product.old_cents), format_money(product.promo_cents)
        size = " small" if len(name) > 41 else ""
        long = " long" if len(promo) > 5 else ""
        cards.append(f'<article class="product" data-row="{(i-1)//COLS+1}" data-col="{(i-1)%COLS+1}"><div class="name{size}">{e(name)}</div><div class="photo">{visual}{review}</div><div class="price"><div>De R$ <span class="old">{old}</span></div><div class="promo{long}"><span>por R$</span><strong>{promo}</strong></div></div></article>')
        audit.append({
            "position": i, "row": (i-1)//COLS+1, "column": (i-1)%COLS+1,
            "source_description": product.description, "display_name": name,
            "ean": product.ean or None, "old_cents": product.old_cents, "promo_cents": product.promo_cents,
            "image_file": item.get("file"), "image_status": status, "origin": source,
            "source_url": item.get("source_url", ""), "generated": generated,
            "origin_unverified": status == "reference_only", "rights_confirmed": bool(item.get("rights_confirmed")), "review_note": note,
        })
    report = {
        "campaign": campaign["name"], "valid_from": start.isoformat(), "valid_to": end.isoformat(),
        "visual_status": campaign.get("visual_status", "pendente"),
        "rows": ROWS, "columns": COLS, "count": len(cards), "ean_count": sum(bool(p.ean) for p in products),
        "approved_count": sum(p["image_status"] == "approved" for p in audit),
        "pending_count": sum(p["image_status"] != "approved" for p in audit),
        "commercial_publication_allowed": False, "reason": "Protótipo de revisão; publicação comercial não implementada.",
        "products": audit,
    }
    page = f'<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; font-src data:; style-src \'unsafe-inline\'"><title>{e(campaign["name"])} · Prévia</title><style>{font_css}{CSS}</style></head><body><main class="page">{header}<div class="validity">{e(validity_label.upper())}</div><section class="products" aria-label="15 produtos, 3 linhas e 5 colunas">{"".join(cards)}</section>{footer}</main></body></html>'
    output = Path(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(page, encoding="utf-8")
    output.with_suffix(".audit.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    from svg_preview import write_svg
    write_svg(output.with_suffix(".svg"), campaign, [(a, lookup.get(key(a["source_description"]), {})) for a in audit], validity_label, get_uri, format_money)
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("spreadsheet")
    parser.add_argument("--config", required=True)
    parser.add_argument("--output", default="output/previa.html")
    args = parser.parse_args()
    try:
        report = render(args.spreadsheet, args.config, args.output)
    except (ValueError, OSError, KeyError, ET.ParseError, InvalidOperation) as err:
        parser.exit(2, f"Erro: {err}\n")
    print(f'{report["count"]} produtos | {report["rows"]} linhas × {report["columns"]} colunas | {report["ean_count"]} EAN | {report["pending_count"]} imagens pendentes de aprovação')
    print(f"Prévia: {args.output}; relatório: {Path(args.output).with_suffix('.audit.json')}")


if __name__ == "__main__":
    main()
