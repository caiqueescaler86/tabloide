import json
import tempfile
import unittest
import zipfile
from pathlib import Path

import acervo

PHOTO="data:image/png;base64,AAAA"
def example():
    return {"schema":1,"seed":{"name":"Campanha teste", "products":[{"name":f"Produto {i}","image":PHOTO} for i in range(9)]},
            "art":{k:PHOTO for k in acervo.ASSET_KEYS},
            "prompts":[{"id":"demo","kind":"art","name":"Teste","text":"</script><script>example</script>"}],
            "fonts":{k:"AAAA" for k in ("Display","Italic","Stripe","Footer")},
            "config":{"store":"Loja exemplo","social":"Contato fictício"}}

def old_html(data):
    content="".join(f'<script type="application/json" id="{id}">{json.dumps(data[key])}</script>'
        for id,key in (("seed","seed"),("art-assets","art"),("prompt-seed","prompts")))
    # A real original package would not have unescaped </script> in JSON.
    content=content.replace("</script><script>example</script>","\\u003c/script>\\u003cscript>example\\u003c/script>")
    content+="".join('@font-face{font-family:"Ikeda '+k+'";src:url(data:font/ttf;base64,'+v+') format("truetype");font-display:swap}' for k,v in data["fonts"].items())
    content+="<script>let sample={store:{enabled:true,text:storeId==='irapuru'?'Loja exemplo':'Outra'},social:{enabled:true,text:storeId==='irapuru'?'Contato fictício':'Outra'}};</script>"
    return content

class PrivateBundleTests(unittest.TestCase):
    def test_import_and_idempotence(self):
        data=example()
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory)
            bundle=root/"v12.zip"
            with zipfile.ZipFile(bundle,"w") as archive:
                archive.writestr("index.html",old_html(data))
                archive.writestr("../not-extracted.txt","do not extract")
            dest=root/"private"/"acervo.json"
            got=acervo.install(bundle,dest)
            self.assertEqual(got,data)
            self.assertEqual(acervo.load(dest),data)
            self.assertFalse((root.parent/"not-extracted.txt").exists())
            with self.assertRaises(FileExistsError): acervo.install(bundle,dest)
            self.assertEqual(acervo.load(dest),data)
    def test_script_escape_and_no_source_asset_leak(self):
        data=example()
        html=acervo.render(data).decode("utf-8")
        self.assertIn('\\u003c/script\\u003e\\u003cscript\\u003eexample',html)
        self.assertNotIn("</script><script>example</script>",html)
        self.assertNotIn("data:font/ttf;base64,", (acervo.ROOT/"index.template.html").read_text(encoding="utf-8"))
    def test_reject_bad_image_and_bad_font(self):
        data=example()
        data["art"]["hero"]="https://example.org/a.png"
        with self.assertRaises(ValueError): acervo.validate(data)
        data=example()
        data["fonts"]["Footer"]="AAAA</style>"
        with self.assertRaises(ValueError): acervo.validate(data)
if __name__=="__main__": unittest.main()
