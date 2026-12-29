import base64
import json
import threading
import urllib.request
import urllib.error
import server
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import photo_store

class PhotoStoreTests(unittest.TestCase):
    def test_original_and_treated_roundtrip_and_dedup(self):
        # Signature fixtures; browser decoder is independently exercised by the UI tests.
        first=b"\xff\xd8\xfforiginal"
        second=b"\x89PNG\r\n\x1a\ntreated"
        a="data:image/jpeg;base64,"+base64.b64encode(first).decode()
        b="data:image/png;base64,"+base64.b64encode(second).decode()
        with tempfile.TemporaryDirectory() as tmp,patch.object(photo_store,"ROOT",Path(tmp)):
            result=photo_store.archive(a,b)
            self.assertEqual(photo_store.archive(a,b),result)
            self.assertEqual(len(list(Path(tmp).iterdir())),2)
            self.assertEqual(photo_store.read_asset(result["original"].split("/")[-1]),(first,"image/jpeg"))
            self.assertEqual(photo_store.read_asset(result["treated"].split("/")[-1]),(second,"image/png"))
            with self.assertRaises(photo_store.PhotoError):photo_store.read_asset("../vision.json")
            with self.assertRaises(photo_store.PhotoError):photo_store.archive(a,"data:image/svg+xml;base64,abcd")
            with patch.object(photo_store,"MAX_STORE",0):
                with self.assertRaises(photo_store.PhotoError):photo_store.archive(a,b)
            self.assertEqual(len(list(Path(tmp).iterdir())),2)
    def test_http_archive_local_only_and_original_readback(self):
        httpd=server.ThreadingHTTPServer(("127.0.0.1",0),server.Handler)
        port=httpd.server_address[1];origin=f"http://127.0.0.1:{port}"
        thread=threading.Thread(target=httpd.serve_forever,daemon=True);thread.start()
        a="data:image/jpeg;base64,"+base64.b64encode(b"\xff\xd8\xfffixture").decode()
        b="data:image/png;base64,"+base64.b64encode(b"\x89PNG\r\n\x1a\nfixture").decode()
        try:
            with tempfile.TemporaryDirectory() as tmp,patch.object(photo_store,"ROOT",Path(tmp)),patch.object(server,"PORT",port),patch.object(server,"ORIGIN",origin):
                payload=json.dumps({"original":a,"treated":b}).encode()
                headers={"Content-Type":"application/json","Origin":origin,"X-Ikeda-Search":"v12"}
                with self.assertRaises(urllib.error.HTTPError) as e:
                    urllib.request.urlopen(urllib.request.Request(origin+"/api/photo-archive",data=payload,headers={"Content-Type":"application/json"}))
                self.assertEqual(e.exception.code,403)
                with urllib.request.urlopen(urllib.request.Request(origin+"/api/photo-archive",data=payload,headers=headers)) as res:
                    result=json.loads(res.read())
                with urllib.request.urlopen(origin+result["original"]) as res:
                    self.assertEqual(res.read(),base64.b64decode(a.split(",")[1]))
                    self.assertEqual(res.headers.get("Content-Type"),"image/jpeg")
                with urllib.request.urlopen(origin+result["treated"]) as res:
                    self.assertEqual(res.read(),base64.b64decode(b.split(",")[1]))
                    self.assertEqual(res.headers.get("Content-Type"),"image/png")
        finally:
            httpd.shutdown();httpd.server_close();thread.join(timeout=2)
