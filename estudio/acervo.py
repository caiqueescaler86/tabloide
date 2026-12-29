"""Extract the operator's private v12 bundle locally; never store it in Git."""
import base64
import json
import re
import tempfile
import zipfile
from pathlib import Path
from os import replace

ROOT = Path(__file__).resolve().parent
PRIVATE = ROOT / "private"
BUNDLE = PRIVATE / "acervo.json"
MAX_SOURCE = 12_000_000
FONT_RE = re.compile(r'@font-face\{font-family:"Ikeda (Display|Italic|Stripe|Footer)";src:url\(data:font/ttf;base64,([A-Za-z0-9+/=]+)\) format\("truetype"\);font-display:swap\}')
ASSET_KEYS = {"hero","footer","weekly","refFeira","refGeneral","refSaudavel","refChurrasco"}
IMAGE_RE = re.compile(r"data:image/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+")

def read_source(path):
    path = Path(path)
    if path.suffix.lower() == ".zip":
        with zipfile.ZipFile(path) as archive:
            item = archive.getinfo("index.html")
            if item.file_size > MAX_SOURCE:
                raise ValueError("Arquivo de origem muito grande.")
            with archive.open(item) as file:
                raw = file.read(MAX_SOURCE + 1)
    elif path.suffix.lower() == ".html":
        if path.stat().st_size > MAX_SOURCE:
            raise ValueError("Arquivo de origem muito grande.")
        raw = path.read_bytes()
    else:
        raise ValueError("Escolha o ZIP v12 ou seu index.html.")
    if len(raw) > MAX_SOURCE:
        raise ValueError("Arquivo de origem muito grande.")
    return raw.decode("utf-8-sig")

def data_script(html, id):
    match = re.search(r'<script\b[^>]*\bid="'+re.escape(id)+r'"[^>]*>([\s\S]*?)</script>', html)
    if not match:
        raise ValueError("O arquivo selecionado não parece ser o mockup v12: " + id)
    return json.loads(match.group(1))

def extract(html):
    fonts = {name: value for name,value in FONT_RE.findall(html)}
    config = {}
    # Extract only text defaults from the known v12 literal. Never execute the old JS.
    for field in ("store", "social"):
        m = re.search(rf"{field}:\{{enabled:true,text:storeId==='irapuru'\?'([^']*)':", html)
        if m:
            config[field] = m.group(1).replace("\\n","\n")
    bundle = {"schema":1, "seed":data_script(html,"seed"),"art":data_script(html,"art-assets"),
              "prompts":data_script(html,"prompt-seed"),"fonts":fonts,"config":config}
    validate(bundle)
    return bundle

def validate(bundle):
    if not isinstance(bundle,dict) or bundle.get("schema") != 1:
        raise ValueError("Formato de acervo não reconhecido.")
    seed, art, prompts, fonts, config = (bundle.get(k) for k in ("seed","art","prompts","fonts","config"))
    if not isinstance(seed,dict) or not isinstance(seed.get("products"),list) or len(seed["products"]) not in (9,12,15):
        raise ValueError("Campanha de referência inválida.")
    if not all(isinstance(p,dict) and isinstance(p.get("name"),str) and isinstance(p.get("image"),str)
               and IMAGE_RE.fullmatch(p["image"]) for p in seed["products"]):
        raise ValueError("Fotos de referência inválidas.")
    if not isinstance(art,dict) or not ASSET_KEYS.issubset(art) or any(
        not isinstance(art[k],str) or not IMAGE_RE.fullmatch(art[k]) for k in ASSET_KEYS):
        raise ValueError("Artes de referência inválidas.")
    if not isinstance(prompts,list) or not prompts or not all(isinstance(p,dict) and all(isinstance(p.get(k),str) for k in ("id","kind","name","text")) for p in prompts):
        raise ValueError("Biblioteca de prompts inválida.")
    if not isinstance(fonts,dict) or set(fonts)!={"Display","Italic","Stripe","Footer"}:
        raise ValueError("Fontes locais incompletas.")
    for font in fonts.values():
        if not isinstance(font,str) or not 4<=len(font)<=900_000 or not re.fullmatch("[A-Za-z0-9+/=]+",font):
            raise ValueError("Fonte inválida.")
        base64.b64decode(font,validate=True)
    if not isinstance(config,dict) or any(not isinstance(v,str) or len(v)>1000 for v in config.values()):
        raise ValueError("Configuração local inválida.")

def install(source, destination=BUNDLE):
    destination=Path(destination)
    if destination.exists():
        raise FileExistsError("Acervo já configurado. O conteúdo não foi sobrescrito.")
    bundle=extract(read_source(source))
    destination.parent.mkdir(parents=True,exist_ok=True)
    # A failed import leaves the old bundle untouched. Never publish the resulting file.
    name=None
    try:
        with tempfile.NamedTemporaryFile("w",encoding="utf-8",dir=destination.parent,delete=False) as f:
            name=f.name
            json.dump(bundle,f,ensure_ascii=False,separators=(",",":"))
        if destination.exists():
            raise FileExistsError("Acervo já configurado.")
        replace(name,destination)
    finally:
        if name and Path(name).exists():
            Path(name).unlink()
    return bundle

def load(destination=BUNDLE):
    destination=Path(destination)
    if destination.stat().st_size>MAX_SOURCE:
        raise ValueError("Acervo grande demais.")
    bundle=json.loads(destination.read_text(encoding="utf-8"))
    validate(bundle)
    return bundle

def pick_source():
    # Most Windows users already have the previous download in Downloads.
    downloads=Path.home()/"Downloads"
    candidates=[downloads/"Ikeda_Estudio_Mockup_v12.zip", ROOT.parent/"Ikeda_Estudio_Mockup_v12.zip"]
    for path in candidates:
        if path.is_file():
            print("Acervo encontrado:",path)
            return path
    print("Na primeira execução, selecione o ZIP anterior Ikeda_Estudio_Mockup_v12.zip.")
    try:
        import tkinter as tk
        from tkinter import filedialog
        root=tk.Tk()
        root.withdraw()
        try:
            root.attributes("-topmost",True)
        except tk.TclError:
            pass
        try:
            choice=filedialog.askopenfilename(title="Selecionar ZIP do Estúdio Ikeda v12",
                initialdir=str(downloads),filetypes=[("Pacote ou HTML do v12","*.zip *.html"),("Todos os arquivos","*.*")])
        finally:
            root.destroy()
        return Path(choice) if choice else None
    except Exception:
        choice=input("Cole o caminho completo do ZIP v12 (Enter cancela): ").strip().strip('"')
        return Path(choice) if choice else None

def ensure():
    if BUNDLE.exists():
        return load()
    path=pick_source()
    if path is None:
        raise ValueError("Configuração cancelada. Baixe o ZIP v12 e execute novamente.")
    bundle=install(path)
    print("Acervo privado configurado; não será enviado ao GitHub.")
    return bundle

def js_json(value):
    # Prevent a closing script tag or HTML injection from imported text.
    return json.dumps(value,ensure_ascii=False,separators=(",",":")).replace("<","\\u003c").replace(">","\\u003e").replace("&","\\u0026")

def render(bundle, root=ROOT):
    validate(bundle)
    root=Path(root)
    template=(root/"index.template.html").read_text(encoding="utf-8")
    font_css="\n".join('@font-face{font-family:"Ikeda '+name+'";src:url(data:font/ttf;base64,'+value+') format("truetype");font-display:swap}' for name,value in bundle["fonts"].items())
    replacements={"PROMPTS":js_json(bundle["prompts"]),"SEED":js_json(bundle["seed"]),
                  "ART":js_json(bundle["art"]),"CONFIG":js_json(bundle["config"]),"FONTS":font_css,
                  "APP":(root/"app.js").read_text(encoding="utf-8")}
    for key in replacements:
        if template.count("__IKEDA_"+key+"__")!=1:
            raise ValueError("Template incompatível: "+key)
    return re.sub(r"__IKEDA_(PROMPTS|SEED|ART|CONFIG|FONTS|APP)__",lambda m:replacements[m[1]],template).encode("utf-8")

if __name__=="__main__":
    import sys
    try:
        if len(sys.argv)>1:
            install(sys.argv[1])
        else:
            ensure()
    except Exception as e:
        print("Não foi possível instalar o acervo:",e)
        raise SystemExit(1)
