"""Local content-addressed photo acervo. No cloud, packages or external image fetch."""
import base64
import hashlib
import os
import re
import tempfile
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent / "private" / "photos"
MAX_BYTES = 5_000_000
MAX_REQUEST = 14_000_000
MAX_STORE = 1_000_000_000  # fail rather than delete existing assets
GUARD = threading.RLock()
ASSET = re.compile(r"([a-f0-9]{64})\.(png|jpg|webp)")
DATA = re.compile(r"data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)")
MIMES = {"png":"image/png","jpg":"image/jpeg","webp":"image/webp"}

class PhotoError(Exception):
    pass

def decode(value):
    if not isinstance(value,str) or len(value)>7_000_000: raise PhotoError("Foto inválida")
    m=DATA.fullmatch(value)
    if not m: raise PhotoError("Formato inválido")
    try: raw=base64.b64decode(m[2],validate=True)
    except ValueError: raise PhotoError("Foto inválida")
    ext={"jpeg":"jpg"}.get(m[1],m[1])
    if not 0<len(raw)<=MAX_BYTES: raise PhotoError("Foto muito grande")
    if not (ext=="jpg" and raw.startswith(b"\xff\xd8\xff") or ext=="png" and raw.startswith(b"\x89PNG\r\n\x1a\n") or ext=="webp" and raw.startswith(b"RIFF") and raw[8:12]==b"WEBP"):
        raise PhotoError("Assinatura de imagem inválida")
    return hashlib.sha256(raw).hexdigest()+"."+ext,raw

def write_asset(name,raw):
    dest=ROOT/name
    if dest.exists():
        if dest.is_symlink() or dest.read_bytes()!=raw: raise PhotoError("Arquivo local inconsistente")
        return
    tmp=None
    try:
        with tempfile.NamedTemporaryFile(dir=ROOT,delete=False) as f:
            tmp=Path(f.name);f.write(raw)
        os.replace(tmp,dest)
    finally:
        if tmp and tmp.exists(): tmp.unlink()

def archive(original,treated):
    assets=[decode(original),decode(treated)]
    with GUARD:
        ROOT.mkdir(parents=True,exist_ok=True)
        additional={n:len(raw) for n,raw in assets if not (ROOT/n).exists()}
        used=sum(p.stat().st_size for p in ROOT.iterdir() if ASSET.fullmatch(p.name) and p.is_file() and not p.is_symlink())
        if used+sum(additional.values())>MAX_STORE: raise PhotoError("Acervo atingiu limite local")
        for name,raw in assets: write_asset(name,raw)
    return {"original":"/api/photo-asset/"+assets[0][0],"treated":"/api/photo-asset/"+assets[1][0]}

def read_asset(name):
    m=ASSET.fullmatch(name)
    if not m: raise PhotoError("Foto inválida")
    p=ROOT/name
    if not p.is_file() or p.is_symlink() or p.stat().st_size>MAX_BYTES: raise PhotoError("Foto ausente")
    data=p.read_bytes()
    if hashlib.sha256(data).hexdigest()!=m[1]: raise PhotoError("Foto local inconsistente")
    return data,MIMES[m[2]]
