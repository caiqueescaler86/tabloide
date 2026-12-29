"""Local mockup, free public catalog lookups and optional vision ranking."""
import base64
import hashlib
import json
import re
import threading
import time
import unicodedata
import urllib.error
import urllib.parse as u
import urllib.request as req
import webbrowser
import acervo
import vision
import photo_store
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = 8765
ORIGIN = f"http://127.0.0.1:{PORT}"
ROOT = Path(__file__).resolve().parent
UA = "IkedaEstudioPrototype/16 (local manual product review)"
STORES = [("Super Muffato", "www.supermuffato.com.br"), ("Coop", "www.coopsupermercado.com.br")]
COMMONS = "commons.wikimedia.org"
IMAGE_HOSTS = ("vtexassets.com", "vteximg.com.br", "wikimedia.org")
MAX_JSON = 2_000_000
MAX_IMAGE = 3_000_000
COOLDOWN = {}
LAST_CALL = {}
LOCK = threading.Lock()
PAGE = None

class Unavailable(Exception):
    pass

def safe_url(url, allowed, suffixes=()):
    try:
        p = u.urlsplit(url)
        host = p.hostname or ""
        return (p.scheme == "https" and p.port in (None, 443) and not p.username and not p.password
                and (host in allowed or any(host.endswith("." + x) for x in suffixes)))
    except (ValueError, TypeError):
        return False

class SafeRedirect(req.HTTPRedirectHandler):
    def __init__(self, allowed, suffixes):
        self.allowed, self.suffixes = allowed, suffixes
    def redirect_request(self, request, fp, code, msg, headers, newurl):
        if not safe_url(newurl, self.allowed, self.suffixes):
            raise Unavailable("Redirecionamento externo não permitido")
        return super().redirect_request(request, fp, code, msg, headers, newurl)

def fetch(url, allowed, suffixes=(), limit=MAX_JSON):
    if not safe_url(url, allowed, suffixes):
        raise Unavailable("Endereço fora das fontes permitidas")
    host = u.urlsplit(url).hostname
    now = time.monotonic()
    if COOLDOWN.get(host, 0) > now:
        raise Unavailable("Fonte temporariamente indisponível")
    time.sleep(max(0, 0.8 - (now - LAST_CALL.get(host, 0))))
    LAST_CALL[host] = time.monotonic()
    opener = req.build_opener(SafeRedirect(allowed, suffixes))
    try:
        request = req.Request(url, headers={"User-Agent": UA, "Accept": "application/json,image/jpeg,image/png,image/webp,*/*;q=0.2"})
        with opener.open(request, timeout=6) as res:
            if not safe_url(res.url, allowed, suffixes):
                raise Unavailable("Redirecionamento não permitido")
            size = res.headers.get("Content-Length")
            if size and int(size) > limit:
                raise Unavailable("Resposta muito grande")
            body = res.read(limit + 1)
            if len(body) > limit:
                raise Unavailable("Resposta muito grande")
            return body, res.headers.get_content_type()
    except (urllib.error.URLError, TimeoutError, OSError, ValueError) as e:
        # Do not bypass CAPTCHA, rate limit or access control. No retries in this batch.
        COOLDOWN[host] = time.monotonic() + 90
        raise Unavailable("Fonte sem resposta ou acesso bloqueado") from e

def fetch_json(url, allowed):
    body, mime = fetch(url, allowed)
    if mime not in ("application/json","text/json"):
        raise Unavailable("Fonte não retornou JSON")
    try:
        return json.loads(body)
    except (ValueError, UnicodeError) as e:
        raise Unavailable("Resposta inválida") from e

def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFKD', str(s).lower()) if not unicodedata.combining(c))

def quantities(s):
    out = set()
    for num, unit in re.findall(r'(?<!\w)(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\b', norm(s)):
        v = float(num.replace(',', '.'))
        out.add(('peso' if unit in ('kg','g') else 'volume', round(v*(1000 if unit in ('kg','l') else 1), 4)))
    return out

def terms(s):
    s = re.sub(r'(?<!\w)\d+(?:[.,]\d+)?\s*(?:kg|g|ml|l)\b', ' ', norm(s))
    return set(re.findall(r'[a-z0-9]+', s)) - {'de','da','do','das','dos','com','e','kg','g','ml','l','un','unidade','pct','pacote','pcte'}

def matches(name, title, ean='', sku_ean=''):
    if ean and ean != str(sku_ean):
        return False
    wanted, actual = terms(name), terms(title)
    if "pimentao" in wanted:
        colors={"amarelo","amarela","verde","vermelho","vermelha","laranja","roxo","roxa"}
        expected=wanted&colors
        if expected and (actual&colors)-expected: return False
    if not wanted or not wanted.issubset(actual):
        return False
    q, aq = quantities(name), quantities(title)
    if q and q != aq:
        return False
    # For loose products, require no explicit conflicting pack size.
    if not q and aq and re.search(r'\bkg\b', norm(name)):
        return False
    return True

def retailers(name, ean, label, host):
    params = {'_from':0,'_to':9}
    if ean:
        params['fq'] = 'alternateIds_Ean:' + ean
    else:
        params['ft'] = name
    url = 'https://' + host + '/api/catalog_system/pub/products/search?' + u.urlencode(params)
    data = fetch_json(url, {host})
    if not isinstance(data,list):
        raise Unavailable("Resposta inesperada do catálogo")
    found = []
    for product in data[:10]:
        if not isinstance(product,dict): continue
        for sku in product.get('items',[])[:15]:
            if not isinstance(sku,dict): continue
            title=' '.join(str(x or '') for x in (product.get('productName'), product.get('brand'), sku.get('name')))
            if not matches(name,title,ean,sku.get('ean','')): continue
            link = u.urljoin('https://' + host, str(product.get('link') or ''))
            if not safe_url(link,{host}) or u.urlsplit(link).path in ('','/'): continue
            for item in sku.get('images',[])[:2]:
                image = item.get('imageUrl','') if isinstance(item,dict) else ''
                if safe_url(image,{host},IMAGE_HOSTS):
                    found.append({'title':str(product.get('productName') or sku.get('name'))[:240],
                                  'source':link,'image_url':image,'provider':label,
                                  'license':'Uso comercial a confirmar com o fornecedor', 'host':host})
                    # More than one catalog image can be assessed, within shortlist limits.
    return found

# Only clearly recognizable unbranded fresh produce. Never use generic Commons photos
# for packaged/branded products; exactly named cultivar required when applicable.
PRODUCE = {
 'uva niagara kg': ('Niagara grape', ('niagara','grape')),
 'maca pink lady kg': ('Pink Lady apple', ('pink','lady','apple')),
 'coco seco kg': ('coconut mature brown', ('coconut',)),
 'limao siciliano kg': ('yellow lemon fruit', ('lemon',)),
 'melao amarelo kg': ('canary melon fruit', ('canary','melon')),
 'berinjela kg': ('eggplant fruit', ('eggplant',)),
 'beterraba kg': ('beetroot', ('beetroot',)),
 'repolho verde kg': ('green cabbage', ('cabbage',)),
 'pimentao amarelo kg': ('yellow bell pepper', ('yellow','pepper')),
}
# Exclude obvious non-photographic results before downloading or spending tokens.
# Metadata is only a heuristic; it does not establish visual quality or identity.
NON_PRODUCT_MEDIA = re.compile(
    r"\b(?:stamps?|postage|philatel\w*|selos?|briefmark\w*|"
    r"illustrations?|ilustrac\w*|drawings?|paintings?|cliparts?|"
    r"logos?|icons?|diagrams?|posters?|collages?|banknotes?)\b"
)
def commons_metadata_ok(name, title, meta):
    fields = [title] + [str(meta.get(key, {}).get('value', '')) for key in
                        ('ObjectName', 'ImageDescription', 'Categories')]
    text = norm(' '.join(re.sub(r'<[^>]*>', ' ', f[:4000]) for f in fields))
    text = re.sub(r'[_/|.-]+', ' ', text)
    if NON_PRODUCT_MEDIA.search(text):
        return False
    if ' '.join(norm(name).split()) == 'pimentao amarelo kg':
        # The promotion is for yellow bell peppers, not a mixed-color assortment.
        if re.search(r"\b(?:mixed|multicolou?red|assorted|tricolou?r|vermelho|verde|red|green|orange|purple)\b", text):
            return False
    return True

def commons(name, ean):
    spec = PRODUCE.get(' '.join(norm(name).split()))
    if not spec or ean:
        return []
    query, words = spec
    params = dict(action='query',generator='search',gsrsearch=query,gsrnamespace=6,gsrlimit=12,
                  prop='imageinfo',iiprop='url|mime|extmetadata',iiurlwidth=600,format='json',formatversion=2)
    data = fetch_json('https://' + COMMONS + '/w/api.php?' + u.urlencode(params), {COMMONS})
    if not isinstance(data,dict) or 'error' in data:
        raise Unavailable("Resposta inesperada do Wikimedia")
    found=[]
    for page in data.get('query',{}).get('pages',[]):
        title=str(page.get('title',''))
        if not all(w in norm(title) for w in words): continue
        info=(page.get('imageinfo') or [{}])[0]
        meta=info.get('extmetadata',{})
        if not commons_metadata_ok(name,title,meta): continue
        license_name=str(meta.get('LicenseShortName',{}).get('value',''))
        # No automatic credit-bearing licenses until the poster supports attribution.
        if license_name.lower() not in ('cc0','cc0 1.0','public domain','pd'): continue
        source=info.get('descriptionurl','')
        image=info.get('thumburl') or info.get('url','')
        if not safe_url(source,{COMMONS}) or not safe_url(image,set(),('wikimedia.org',)): continue
        if info.get('mime') not in ('image/jpeg','image/png','image/webp'): continue
        found.append({'title':title[:240],'source':source,'image_url':image,
                      'provider':'Wikimedia Commons','license':license_name, 'host':COMMONS})
    return found

def image_data(candidate):
    data, mime = fetch(candidate['image_url'], {candidate['host']}, IMAGE_HOSTS, MAX_IMAGE)
    valid = (mime == 'image/jpeg' and data.startswith(b'\xff\xd8\xff')
          or mime == 'image/png' and data.startswith(b'\x89PNG\r\n\x1a\n')
          or mime == 'image/webp' and data.startswith(b'RIFF') and data[8:12] == b'WEBP')
    if not valid:
        raise Unavailable("A fonte não retornou foto JPG, PNG ou WebP")
    return 'data:' + mime + ';base64,' + base64.b64encode(data).decode('ascii')

def candidate_result(candidate, attempts, visual_status, reason="", **extra):
    return {"status":"found","image":candidate["image"],"source":candidate["source"],
            "image_url":candidate["image_url"],"title":candidate["title"],
            "provider":candidate["provider"],"license":candidate["license"],"attempts":attempts,
            "vision_status":visual_status,"vision_reason":reason,**extra}

def search(name, ean, policy=None):
    policy=vision.quality_policy(policy)
    attempts=[]
    visual=vision.status()
    use_ai=visual["ready"]
    shortlist=[]
    seen_urls=set()
    seen_bytes=set()
    sources=[(label, lambda label=label,host=host:retailers(name,ean,label,host)) for label,host in STORES]
    if not ean and ' '.join(norm(name).split()) in PRODUCE:
        sources.append(('Wikimedia Commons',lambda:commons(name,ean)))
    for label, lookup in sources:
        try:
            candidates=lookup()
            if not candidates:
                attempts.append({'source':label,'status':'sem correspondência'})
                continue
            received=0
            for candidate in candidates[:4 if use_ai else 2]:
                if candidate["image_url"] in seen_urls: continue
                seen_urls.add(candidate["image_url"])
                try:
                    img=image_data(candidate)
                    digest=hashlib.sha256(img.encode('ascii')).digest()
                    if digest in seen_bytes: continue
                    seen_bytes.add(digest)
                    photo={**candidate,"image":img}
                    if not use_ai:
                        attempts.append({'source':label,'status':'candidata encontrada'})
                        return candidate_result(photo,attempts,"unavailable" if visual["configured"] else "off",
                                                visual["message"] if visual["configured"] else "")
                    shortlist.append(photo);received+=1
                    if received>=2 or len(shortlist)>=vision.MAX_IMAGES: break
                except Unavailable:
                    pass
            attempts.append({'source':label,'status':f'{received} candidata(s) encontrada(s)' if received else 'foto indisponível ou repetida'})
            if len(shortlist)>=vision.MAX_IMAGES: break
        except (Unavailable, ValueError, TypeError, AttributeError, KeyError):
            attempts.append({'source':label,'status':'fonte indisponível'})
    if shortlist:
        try:
            assessment=vision.assess(name,ean,shortlist,policy)
            audit=[{**row,"source":shortlist[row["id"]-1]["provider"],
                    "title":shortlist[row["id"]-1]["title"]} for row in assessment["ranked"]]
            meta={"vision_count":assessment["evaluated"],"vision_model":assessment["model"],
                  "vision_score":assessment["quality"],"vision_audit":audit,"vision_policy":policy}
            if assessment["index"] is None:
                return {"status":"vision_rejected","attempts":attempts,"vision_status":"rejected",
                        "vision_reason":assessment["reason"],**meta}
            return candidate_result(shortlist[assessment["index"]],attempts,"selected",
                                    assessment["reason"],**meta)
        except (vision.VisionError, OSError):
            # A usable source photo stays a candidate. Never report it as chosen by AI.
            return candidate_result(shortlist[0],attempts,"unavailable","Análise visual indisponível; confira manualmente",
                                    vision_count=0,vision_model=vision.MODEL)
    status='unavailable' if any(a['status']!='sem correspondência' for a in attempts) else 'not_found'
    return {'status':status,'attempts':attempts,'vision_status':'not_run'}


def valid_ean(ean):
    if not ean: return True
    if not re.fullmatch(r'\d{8}|\d{12}|\d{13}|\d{14}',ean): return False
    return (sum(int(d)*(3 if i%2 else 1) for i,d in enumerate(reversed(ean))) % 10)==0

class Handler(BaseHTTPRequestHandler):
    def permitted(self):
        return self.headers.get('Host') == f'127.0.0.1:{PORT}'
    def reply(self,status,body,mime='application/json; charset=utf-8'):
        if not isinstance(body,bytes): body=json.dumps(body,ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(body)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('X-Frame-Options','DENY')
        self.end_headers()
        try: self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError): pass
    def do_GET(self):
        if not self.permitted(): return self.reply(403,{'error':'Acesso somente local'})
        if self.path in ('/','/index.html'):
            return self.reply(200,PAGE,'text/html; charset=utf-8') if PAGE is not None else self.reply(503,{'error':'Acervo ainda não configurado'})
        if self.path == '/api/search-ready': return self.reply(200,{'ok':True})
        if self.path == '/api/vision-status': return self.reply(200,vision.status())
        if self.path.startswith('/api/photo-asset/'):
            try:
                data,mime=photo_store.read_asset(self.path.removeprefix('/api/photo-asset/'))
                return self.reply(200,data,mime)
            except (photo_store.PhotoError,OSError):
                return self.reply(404,{'error':'Foto não encontrada no acervo local'})
        return self.reply(404,{'error':'Não encontrado'})
    def do_POST(self):
        if (not self.permitted() or self.headers.get('Origin') != ORIGIN
                or self.headers.get('X-Ikeda-Search') != 'v12'):
            return self.reply(403,{'error':'Acesso somente pelo Estúdio local'})
        if self.path not in ('/api/search-photo','/api/vision-config','/api/vision-test','/api/photo-archive'): return self.reply(404,{'error':'Não encontrado'})
        try:
            size=int(self.headers.get('Content-Length','0'))
            limit=photo_store.MAX_REQUEST if self.path=='/api/photo-archive' else 16_384 if self.path=='/api/search-photo' else 4096
            if not 0<size<=limit or self.headers.get_content_type()!='application/json': raise ValueError()
            data=json.loads(self.rfile.read(size))
            if not isinstance(data,dict): raise ValueError()
            if self.path=='/api/photo-archive':
                try: return self.reply(200,photo_store.archive(data.get('original'),data.get('treated')))
                except (photo_store.PhotoError,OSError): return self.reply(400,{'error':'Não foi possível guardar as versões da foto localmente.'})
            if self.path in ('/api/vision-config','/api/vision-test'):
                if not LOCK.acquire(blocking=False):
                    return self.reply(429,{'error':'Aguarde a busca atual antes de configurar a IA.'})
                try:
                    if self.path=='/api/vision-test':
                        return self.reply(200,vision.test_connection())
                    return self.reply(200,vision.configure(data.get('key',''),data.get('free_confirmed'),data.get('disable') is True))
                except (vision.VisionError,OSError) as e:
                    return self.reply(400,{'error':str(e) if isinstance(e,vision.VisionError) else 'Não foi possível gravar a configuração local'})
                finally: LOCK.release()
            name=data.get('name','')
            ean=data.get('ean','')
            try: policy=vision.quality_policy(data.get('quality'))
            except vision.VisionError: return self.reply(400,{'error':'Padrão visual inválido'})
            if not isinstance(name,str) or not 2<=len(name.strip())<=250 or not isinstance(ean,str) or not valid_ean(ean): raise ValueError()
        except (ValueError, TypeError, AttributeError):
            return self.reply(400,{'error':'Descrição ou EAN inválido'})
        if not LOCK.acquire(blocking=False):
            return self.reply(429,{'error':'Outra busca em andamento. Tente novamente.'})
        try:
            result=search(name.strip(),ean,policy)
            self.reply(200,result)
        except Exception:
            self.reply(502,{'error':'Busca temporariamente indisponível'})
        finally: LOCK.release()
    def log_message(self, format, *args):
        # Never store product descriptions, EAN or external image URLs in logs.
        pass

if __name__ == '__main__':
    try:
        PAGE=acervo.render(acervo.ensure())
    except Exception as e:
        print('Não foi possível preparar o Estúdio:',e)
        raise SystemExit(1)
    try:
        server=ThreadingHTTPServer(('127.0.0.1',PORT),Handler)
    except OSError:
        print(f'Porta {PORT} em uso. Feche o Estúdio anterior e tente novamente.')
        raise SystemExit(1)
    print('Estúdio Ikeda – busca gratuita local:',ORIGIN,flush=True)
    print('Mantenha esta janela aberta. Ctrl+C encerra.',flush=True)
    if '--no-browser' not in __import__('sys').argv:
        webbrowser.open(ORIGIN)
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()
