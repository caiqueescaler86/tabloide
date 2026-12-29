import base64
import json
import tempfile
import unittest
import urllib.error
from pathlib import Path
from unittest.mock import patch

import server
import vision

# Synthetic image-format fixture for the request-body test. No external photos or real keys.
DATA="data:image/jpeg;base64,"+base64.b64encode(b"\xff\xd8\xfffixture").decode()
KEY="TEST_KEY_NOT_A_REAL_CREDENTIAL_12345"
def photo(i):
    return {"title":"Produto Exemplo 500 g","image":DATA,"provider":"Fonte "+str(i),
            "source":"https://www.supermuffato.com.br/p"+str(i)+"/p",
            "image_url":"https://sample.vtexassets.com/p"+str(i)+".jpg","license":"Uso a confirmar","host":"www.supermuffato.com.br"}
def response(photos):
    return {"candidates":[{"finishReason":"STOP","content":{"parts":[{"text":json.dumps({"photos":photos})}]}}]}
def row(i,q,identity="compatible"):
    return {"id":i,"quality":q,"identity":identity,"reason":"Foto de teste "+str(i)}
class VisionTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        path=Path(self.temp.name)
        self.stack=[patch.object(vision,"CONFIG",path/"private"/"vision.json"),
                    patch.object(vision,"USAGE",path/"private"/"vision_usage.json"),
                    patch.object(vision,"MIN_INTERVAL",0)]
        for p in self.stack:p.start()
    def tearDown(self):
        for p in reversed(self.stack):p.stop()
        self.temp.cleanup()
    def enable(self):
        self.assertTrue(vision.configure(KEY,True)["ready"])
    def test_no_calls_without_key_and_explicit_free_confirmation(self):
        self.assertFalse(vision.status()["ready"])
        self.assertRaises(vision.VisionError,vision.configure,KEY,False)
        with patch.object(vision,"request_model") as send:
            self.assertRaises(vision.VisionError,vision.assess,"Produto Exemplo 500 g","",[photo(1)])
            send.assert_not_called()
        self.enable()
        self.assertNotIn(KEY,json.dumps(vision.status()))
        self.assertFalse(vision.configure("",False,True)["configured"])
    def test_best_compatible_not_prettiest_wrong(self):
        self.enable()
        with patch.object(vision,"request_model",return_value=response([row(1,99,"mismatch"),row(2,78),row(3,94)])) as send:
            result=vision.assess("Produto Exemplo 500 g","",[photo(1),photo(2),photo(3)])
            self.assertEqual(result["index"],2);self.assertEqual(result["quality"],94);self.assertEqual(result["evaluated"],3)
            self.assertEqual(send.call_count,1)
            key,body=send.call_args.args
            self.assertEqual(key,KEY)
            self.assertEqual(len([p for p in body["contents"][0]["parts"] if "inlineData" in p]),3)
            self.assertNotIn(KEY,json.dumps(body))
            self.assertNotIn("tools",body)
        self.assertEqual(vision.status()["used"],1)
    def test_no_acceptable_does_not_invent_choice(self):
        self.enable()
        with patch.object(vision,"request_model",return_value=response([row(1,98,"uncertain"),row(2,69)])):
            self.assertIsNone(vision.assess("Produto Exemplo 500 g","",[photo(1),photo(2)])["index"])
    def test_invalid_model_response(self):
        self.enable()
        for raw in (response([row(1,80),row(1,95)]),response([row(1,101),row(2,95)]),response([row(4,99),row(2,95)])):
            with patch.object(vision,"request_model",return_value=raw):
                with self.assertRaises(vision.VisionError): vision.assess("Produto Exemplo 500 g","",[photo(1),photo(2)])
    def test_budget_survives_key_changes(self):
        self.enable()
        with patch.object(vision,"MAX_CALLS",2),patch.object(vision,"request_model",return_value=response([row(1,95)])) as send:
            for _ in range(2): vision.assess("Produto Exemplo 500 g","",[photo(1)])
            self.assertFalse(vision.status()["ready"])
            vision.configure(KEY+"NEW",True)
            with self.assertRaises(vision.VisionError): vision.assess("Produto Exemplo 500 g","",[photo(1)])
            self.assertEqual(send.call_count,2)
    def test_provider_429_pause(self):
        self.enable()
        with patch("urllib.request.build_opener") as build:
            build.return_value.open.side_effect=urllib.error.HTTPError(vision.ENDPOINT,429,"Quota",None,None)
            with self.assertRaises(vision.VisionError):vision.assess("Produto Exemplo 500 g","",[photo(1)])
            self.assertFalse(vision.status()["ready"])
            self.assertEqual(vision.status()["used"],1)
            build.return_value.open.assert_called_once()
            req=build.return_value.open.call_args.args[0]
            self.assertEqual(req.full_url,vision.ENDPOINT)
            self.assertNotIn(KEY,req.full_url)
            self.assertEqual(req.get_header("X-goog-api-key"),KEY)
    def test_search_shortlist_with_vision_and_fallback(self):
        self.enable()
        candidates=[photo(1),photo(2),photo(3)]
        # Distinct bytes avoid dedup, and second catalog yields the third candidate.
        images=[DATA+str(i) for i in range(3)]
        with patch.object(server,"retailers",side_effect=[candidates[:2],candidates[2:]]),patch.object(server,"image_data",side_effect=images),patch.object(vision,"assess",return_value={"index":2,"quality":93,"reason":"Melhor enquadramento","evaluated":3,"model":vision.MODEL,"ranked":[row(3,93),row(2,88),row(1,72)]}) as rank:
            found=server.search("Produto Exemplo 500 g","")
            self.assertEqual(found["vision_status"],"selected")
            self.assertEqual(found["source"],candidates[2]["source"])
            self.assertEqual(found["vision_score"],93);self.assertEqual(rank.call_count,1)
        with patch.object(server,"retailers",side_effect=[[photo(1)],[]]),patch.object(server,"image_data",return_value=DATA),patch.object(vision,"assess",side_effect=vision.VisionError("indisponível")):
            found=server.search("Produto Exemplo 500 g","")
            self.assertEqual(found["status"],"found");self.assertEqual(found["vision_status"],"unavailable")
        with patch.object(server,"retailers",side_effect=[[photo(1)],[]]),patch.object(server,"image_data",return_value=DATA),patch.object(vision,"assess",return_value={"index":None,"quality":None,"reason":"Identidade incerta","evaluated":1,"model":vision.MODEL,"ranked":[row(1,95,"uncertain")]}):
            rejected=server.search("Produto Exemplo 500 g","")
            self.assertEqual(rejected["status"],"vision_rejected");self.assertNotIn("image",rejected)
    def test_duplicate_images_no_extra_tokens(self):
        self.enable()
        with patch.object(server,"retailers",side_effect=[[photo(1),photo(2)],[photo(3)]]),patch.object(server,"image_data",return_value=DATA),patch.object(vision,"assess",return_value={"index":0,"quality":90,"reason":"Boa","evaluated":1,"model":vision.MODEL,"ranked":[row(1,90)]}) as rank:
            self.assertEqual(server.search("Produto Exemplo 500 g","")["vision_count"],1)
            self.assertEqual(len(rank.call_args.args[2]),1)

if __name__=="__main__": unittest.main()
