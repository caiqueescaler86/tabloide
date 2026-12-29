import base64
import json
import tempfile
import unittest
import urllib.error
import urllib.request
import threading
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
    return {"id":i,"quality":q,"identity":identity,"blocked":False,"scores":{k:q for k in vision.WEIGHTS},"reason":"Foto de teste "+str(i)}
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
    def test_key_saved_and_read_back_without_api_call(self):
        # An opaque authorization key may be longer than legacy standard keys.
        long_key="TEST_AUTH_KEY_"+("x"*260)
        with patch.object(vision,"model_access") as model,patch.object(vision,"request_model") as generate:
            state=vision.configure(long_key,True)
            self.assertTrue(state["key_saved"])
            self.assertEqual(state["connection"],"unchecked")
            self.assertGreater(state["saved_at"],0)
            self.assertTrue(vision.CONFIG.exists())
            self.assertEqual(vision.status(),state)
            self.assertNotIn(long_key,json.dumps(state))
            model.assert_not_called();generate.assert_not_called()
        with self.assertRaises(vision.VisionError):
            vision.configure(KEY+"\r\nInjected: header",True)
        self.assertEqual(vision.config()["key"],long_key)
        self.assertTrue(vision.status()["ready"])
    def test_saved_key_independent_of_bad_usage_file(self):
        self.enable()
        vision.USAGE.write_text('{"calls":"invalid"}',encoding="utf-8")
        state=vision.status()
        self.assertTrue(state["key_saved"])
        self.assertTrue(state["storage_error"])
        self.assertFalse(state["ready"])
    def test_connection_metadata_only_and_persisted(self):
        self.enable()
        with patch("urllib.request.build_opener") as build,patch.object(vision,"request_model") as generate:
            reply=build.return_value.open.return_value.__enter__.return_value
            reply.url=vision.MODEL_ENDPOINT
            reply.read.return_value=json.dumps({"name":"models/"+vision.MODEL,"supportedGenerationMethods":["generateContent"]}).encode()
            state=vision.test_connection()
            self.assertEqual(state["connection"],"verified")
            self.assertEqual(state["used"],0)
            req=build.return_value.open.call_args.args[0]
            self.assertEqual(req.get_method(),"GET")
            self.assertEqual(req.full_url,vision.MODEL_ENDPOINT)
            self.assertEqual(req.get_header("X-goog-api-key"),KEY)
            self.assertNotIn(KEY,req.full_url)
            self.assertIsNone(req.data)
            generate.assert_not_called()
        self.assertEqual(vision.status(),state)
        self.assertNotIn(KEY,json.dumps(state))
        self.assertEqual(vision.configure(KEY+"NEW",True)["connection"],"unchecked")
    def test_rejected_key_distinct_from_missing_key_and_retry(self):
        self.enable()
        with patch("urllib.request.build_opener") as build:
            build.return_value.open.side_effect=urllib.error.HTTPError(vision.MODEL_ENDPOINT,401,"Unauthorized",None,None)
            state=vision.test_connection()
        self.assertTrue(state["key_saved"])
        self.assertEqual(state["connection"],"rejected")
        self.assertFalse(state["ready"])
        self.assertEqual(state["used"],0)
        with patch.object(vision,"request_model") as generate:
            with self.assertRaises(vision.VisionError): vision.assess("Produto 500g","",[photo(1)])
            generate.assert_not_called()
        with patch.object(vision,"model_access",return_value=("verified","Acesso ao modelo verificado")):
            self.assertTrue(vision.test_connection()["ready"])
        self.assertFalse(vision.configure("",False,True)["key_saved"])
    def test_http_save_then_reopen_then_test(self):
        httpd=server.ThreadingHTTPServer(("127.0.0.1",0),server.Handler)
        port=httpd.server_address[1]
        origin=f"http://127.0.0.1:{port}"
        thread=threading.Thread(target=httpd.serve_forever,daemon=True)
        thread.start()
        def call(path,body=None):
            headers={"Origin":origin,"X-Ikeda-Search":"v12","Content-Type":"application/json"}
            req=urllib.request.Request(origin+path,headers=headers,data=None if body is None else json.dumps(body).encode())
            with urllib.request.urlopen(req,timeout=5) as resp:
                result=json.loads(resp.read())
            self.assertNotIn(KEY,json.dumps(result))
            return result
        try:
            with patch.object(server,"PORT",port),patch.object(server,"ORIGIN",origin),patch.object(vision,"model_access",return_value=("verified","Acesso ao modelo verificado")) as model:
                self.assertFalse(call("/api/vision-status")["key_saved"])
                saved=call("/api/vision-config",{"key":KEY,"free_confirmed":True})
                self.assertTrue(saved["key_saved"])
                self.assertEqual(call("/api/vision-status"),saved)
                model.assert_not_called()
                tested=call("/api/vision-test",{})
                self.assertEqual(tested["connection"],"verified")
                self.assertEqual(tested["used"],0)
                self.assertEqual(call("/api/vision-status"),tested)
                model.assert_called_once_with(KEY)
                self.assertFalse(call("/api/vision-config",{"disable":True})["key_saved"])
        finally:
            httpd.shutdown();httpd.server_close();thread.join(timeout=2)
    def test_policy_weights_threshold_prompt_and_eliminators(self):
        self.enable()
        policy={"minimum":85,"weights":{"commercial":100,"background":0,"sharpness":0,"framing":0,"lighting":0},
                "instructions":"Apenas pimentão amarelo, fundo homogêneo.","prompt_id":"horti-v1","prompt_name":"Hortifruti v1","revision":2}
        blocked=row(1,100);blocked["blocked"]=True
        scored=row(2,10);scored["scores"]["commercial"]=89
        scored["quality"]=10  # Ignore any model-supplied aggregate score.
        too_low=row(3,84)
        with patch.object(vision,"request_model",return_value=response([blocked,scored,too_low])) as send:
            result=vision.assess("Pimentão amarelo kg","",[photo(1),photo(2),photo(3)],policy)
            self.assertEqual(result["index"],1);self.assertEqual(result["quality"],89)
            self.assertIn(policy["instructions"],send.call_args.args[1]["contents"][0]["parts"][0]["text"])
        self.assertRaises(vision.VisionError,vision.quality_policy,{"minimum":85,"weights":{"commercial":80}})
        bad=row(1,95);bad["scores"]["background"]=101
        self.assertRaises(vision.VisionError,vision.parse_response,response([bad]),1)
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
