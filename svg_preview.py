"""SVG reviewer preview, using the same validated import and image audit."""
import html
import re
import textwrap
from pathlib import Path


def write_svg(output, campaign, products, validity_label, get_uri, money):
    e = lambda s: html.escape(str(s), quote=True)
    ref = campaign.get("reference")
    W, H = 1049, 1499
    hero_h, footer_h = 480, 123
    layers = ['<rect width="1049" height="1499" fill="#10234f"/>']
    defs = []
    if ref:
        sw, sh, he, fs = (int(ref[k]) for k in ("width", "height", "header_end_px", "footer_start_px"))
        hero_h, footer_h = W * he / sw, W * (sh - fs) / sw
        src = get_uri(ref["file"])
        defs.append(f'<image id="reference-art" width="{sw}" height="{sh}" href="{src}"/><clipPath id="hero-clip"><rect width="{W}" height="{hero_h}"/></clipPath><clipPath id="footer-clip"><rect y="{H-footer_h}" width="{W}" height="{footer_h}"/></clipPath>')
        layers.append(f'<g clip-path="url(#hero-clip)"><use href="#reference-art" transform="scale({W/sw})"/></g>')
        layers.append(f'<g clip-path="url(#footer-clip)"><use href="#reference-art" transform="translate(0 {H-footer_h-fs*W/sw}) scale({W/sw})"/></g>')
    else:
        if campaign.get("header_file"):
            layers.append(f'<image width="{W}" height="{hero_h}" href="{get_uri(campaign["header_file"])}" preserveAspectRatio="xMidYMid meet"/>')
        else:
            lines = textwrap.wrap(campaign["name"].upper(), 18) or ["CAMPANHA"]
            for i, line in enumerate(lines):
                layers.append(f'<text x="524.5" y="{175+i*85}" font-family="Bebas Neue" font-size="76" fill="#f7d269" text-anchor="middle">{e(line)}</text>')
        if campaign.get("footer_file"):
            layers.append(f'<image x="0" y="{H-footer_h}" width="{W}" height="{footer_h}" href="{get_uri(campaign["footer_file"])}" preserveAspectRatio="xMidYMid meet"/>')
        else:
            layers.append('<text x="524.5" y="1450" font-size="22" fill="white" text-anchor="middle">Rodapé e identidade visual a aprovar</text>')
    layers.append('<rect x="12" y="12" width="228" height="31" rx="5" fill="#0d1936" stroke="#dfc174"/><text x="126" y="33" font-size="18" fill="#fff0ad" text-anchor="middle">PRÉVIA · NÃO PUBLICAR</text>')
    layers.append(f'<rect x="0" y="{hero_h}" width="{W}" height="33" fill="#ffe32d"/><text x="524.5" y="{hero_h+25}" fill="#152554" font-family="Bebas Neue" text-anchor="middle" font-size="26">{e(validity_label.upper())}</text>')
    gy, gh = hero_h+33, H-footer_h-hero_h-33
    layers.append(f'<rect x="37" y="{gy}" width="975" height="{gh}" fill="#fff" rx="19"/>')
    cw, ch = (975-20-12*4)/5, (gh-16-11*2)/3
    for i, (a, config) in enumerate(products):
        cx, cy = 47+(i%5)*(cw+12), gy+8+(i//5)*(ch+11)
        mid = cx+cw/2
        name = re.sub(r"(\d) +(?=(?:kg|g|ml|L)\b)", r"\1" + "\u00a0", a["display_name"])
        # Conservative line lengths chosen for the included condensed typeface.
        size = 22
        lines = textwrap.wrap(name, width=20, break_long_words=False, break_on_hyphens=False)
        if len(lines)>2:
            size = 19
            lines = textwrap.wrap(name, width=25, break_long_words=False, break_on_hyphens=False)
        if len(lines)>3 or any(len(s)>25 for s in lines):
            size = 16
            lines = textwrap.wrap(name, width=29, break_long_words=True, break_on_hyphens=False)
        if len(lines)>3:
            raise ValueError(f"Descrição longa demais para a grade SVG: {name}")
        for j, line in enumerate(lines):
            ty=cy+25-(len(lines)-1)*size*.48+j*size*1.02
            layers.append(f'<text x="{mid}" y="{ty}" font-size="{size}" font-weight="700" font-style="italic" text-anchor="middle" fill="#171717">{e(line)}</text>')
        iy, ih = cy+53, ch-53-65
        src = None
        if a["image_status"] != "missing" and config.get("file"):
            src = get_uri(config["file"])
        if src and config.get("crop"):
            crop = config["crop"]
            x,y,w,h,sw,sh = (int(crop[k]) for k in ("x","y","w","h","width","height"))
            scale=min((cw-6)/w,ih/h)
            px,py0=cx+(cw-w*scale)/2,iy+(ih-h*scale)/2
            defs.append(f'<clipPath id="product-crop-{i}"><rect x="{px}" y="{py0}" width="{w*scale}" height="{h*scale}"/></clipPath>')
            layers.append(f'<g clip-path="url(#product-crop-{i})"><image x="{px-x*scale}" y="{py0-y*scale}" width="{sw*scale}" height="{sh*scale}" href="{src}"/></g>')
        elif src:
            layers.append(f'<image x="{cx+3}" y="{iy}" width="{cw-6}" height="{ih}" href="{src}" preserveAspectRatio="xMidYMid meet"/>')
        else:
            layers.append(f'<rect x="{cx+8}" y="{iy+7}" width="{cw-16}" height="{ih-14}" rx="9" fill="#f3f5f9" stroke="#a0adbd" stroke-dasharray="5 5"/><text x="{mid}" y="{iy+ih/2}" font-size="19" fill="#65728a" text-anchor="middle">Imagem pendente</text>')
        note = "Origem a validar" if a["image_status"]=="reference_only" else "Imagem gerada por IA" if a["generated"] else None
        if note:
            layers.append(f'<rect x="{cx}" y="{iy+ih-19}" width="{cw}" height="19" fill="#fff0c7"/><text x="{mid}" y="{iy+ih-5}" text-anchor="middle" font-size="15" fill="#704a05">{note}</text>')
        py = cy+ch-64
        old, promo = money(a["old_cents"]), money(a["promo_cents"])
        psize = 35 if len(promo)<=5 else 28
        layers.append(f'<rect x="{cx}" y="{py}" width="{cw}" height="64" rx="14" fill="#16346f"/>'
                      f'<text x="{cx+9}" y="{py+23}" font-size="22" font-style="italic" fill="white">De R$ <tspan text-decoration="line-through">{old}</tspan></text>'
                      f'<text x="{cx+9}" y="{py+52}" font-size="22" font-style="italic" fill="white">por R$</text>'
                      f'<text x="{cx+cw-8}" y="{py+53}" font-size="{psize}" font-weight="700" font-style="italic" fill="#ffe547" text-anchor="end">{promo}</text>')
    markup = f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><title>{e(campaign["name"])} - Prévia</title><defs>{"".join(defs)}</defs><g font-family="Barlow Condensed,Arial,sans-serif">{"".join(layers)}</g></svg>'
    # SVG 1.1 xlink compatibility for Inkscape.
    markup = markup.replace(' href="', ' xlink:href="')
    Path(output).write_text(markup, encoding="utf-8")
