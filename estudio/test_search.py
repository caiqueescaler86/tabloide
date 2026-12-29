import unittest
from unittest.mock import patch
import server

class SearchTests(unittest.TestCase):
    def setUp(self):
        patcher=patch.object(server.vision,"status",return_value={"ready":False,"configured":False,"message":"IA não configurada"})
        patcher.start();self.addCleanup(patcher.stop)
    def test_identity(self):
        self.assertTrue(server.matches('Café Brasileiro 500 g','Cafe Brasileiro Tradicional 0,5 kg'))
        self.assertFalse(server.matches('Café Brasileiro 500 g','Cafe Brasileiro Tradicional 250 g'))
        self.assertFalse(server.matches('Café Brasileiro 500 g','Cafe Pilão 500 g'))
        self.assertFalse(server.matches('Macarrão Renata ovos 500 g','Macarrao Renata semola 500 g'))
        self.assertFalse(server.matches('Café Brasileiro 500 g','Cafe Brasileiro 500 g', '7890000000000','123'))
        self.assertTrue(server.matches('Alcatra com maminha kg','Alcatra bovina com maminha kg'))
        self.assertFalse(server.matches('Maçã Pink Lady kg','Maçã Gala kg'))
        self.assertFalse(server.matches('Pimentão amarelo kg','Pimentão amarelo vermelho e verde kg'))
        self.assertTrue(server.matches('Pimentão amarelo kg','Pimentão amarelo kg'))
    def test_ean(self):
        self.assertTrue(server.valid_ean('7891000100103'))
        self.assertFalse(server.valid_ean('7891000100104'))
    def test_url(self):
        self.assertTrue(server.safe_url('https://coopsp.vtexassets.com/arquivos/ids/123/a.jpg',set(),server.IMAGE_HOSTS))
        for url in ('https://vtexassets.com.evil.org/a','http://123.vtexassets.com/a','https://127.0.0.1/a','https://x.vtexassets.com:8080/a','https://user@x.vtexassets.com/a'):
            self.assertFalse(server.safe_url(url,set(),server.IMAGE_HOSTS))
    def test_retailer_match(self):
        products=[{'productName':'Cafe Brasileiro 250g','brand':'Brasileiro','link':'https://www.supermuffato.com.br/a/p','items':[{'name':'Cafe 250g','images':[{'imageUrl':'https://a.vtexassets.com/a.jpg'}]}]},
                  {'productName':'Cafe Brasileiro Tradicional 500g','brand':'Brasileiro','link':'https://www.supermuffato.com.br/b/p','items':[{'name':'Cafe 500g','images':[{'imageUrl':'https://a.vtexassets.com/b.jpg'}]}]}]
        with patch.object(server,'fetch_json',return_value=products):
            found=server.retailers('Café Brasileiro 500 g','','Muffato','www.supermuffato.com.br')
            self.assertEqual(len(found),1);self.assertTrue(found[0]['image_url'].endswith('/b.jpg'))
    def test_candidate_no_paid_calls(self):
        item={'title':'Café Brasileiro 500g','provider':'Coop','source':'https://www.coopsupermercado.com.br/a/p','image_url':'https://coopsp.vtexassets.com/a.jpg','license':'Uso a confirmar','host':'www.coopsupermercado.com.br'}
        with patch.object(server,'retailers',side_effect=[[],[item]]), patch.object(server,'image_data',return_value='data:image/jpeg;base64,abc'):
            result=server.search('Café Brasileiro 500 g','')
            self.assertEqual(result['status'],'found');self.assertEqual(result['provider'],'Coop');self.assertEqual(len(result['attempts']),2)
        with patch.object(server,'retailers',return_value=[]):
            self.assertEqual(server.search('Café Brasileiro 500 g','')['status'],'not_found')
        with patch.object(server,'retailers',side_effect=server.Unavailable()):
            self.assertEqual(server.search('Café Brasileiro 500 g','')['status'],'unavailable')
    def test_web_image_content(self):
        item={'image_url':'https://coopsp.vtexassets.com/a.jpg','host':'www.coopsupermercado.com.br'}
        with patch.object(server,'fetch',return_value=(b'<html>','image/jpeg')):
            with self.assertRaises(server.Unavailable):server.image_data(item)
    def test_commons_only_cc0(self):
        pages=[{'title':'File:Yellow lemon fruit.jpg','imageinfo':[{'mime':'image/jpeg','descriptionurl':'https://commons.wikimedia.org/wiki/File:Lemon.jpg','thumburl':'https://upload.wikimedia.org/lemon.jpg','extmetadata':{'LicenseShortName':{'value':lic}}}]} for lic in ('CC BY-SA 4.0','CC0')]
        with patch.object(server,'fetch_json',return_value={'query':{'pages':pages}}):
            self.assertEqual(len(server.commons('Limão siciliano kg','')),1)
            self.assertEqual(server.commons('Café Brasileiro 500 g',''),[])
    def test_commons_rejects_non_photos_and_wrong_color(self):
        def page(title, description=''):
            return {'title':title,'imageinfo':[{'mime':'image/jpeg',
                'descriptionurl':'https://commons.wikimedia.org/wiki/File:Candidate.jpg',
                'thumburl':'https://upload.wikimedia.org/candidate.jpg',
                'extmetadata':{'LicenseShortName':{'value':'CC0'},'ImageDescription':{'value':description}}}]}
        beet=[page('File:Beetroot postage stamp.jpg'),page('File:Beetroot.jpg','<p>Illustration on a stamp</p>'),page('File:Beetroot fresh.jpg')]
        peppers=[page('File:Yellow bell pepper.jpg','red, green and yellow bell peppers'),page('File:Yellow bell pepper isolated.jpg')]
        with patch.object(server,'fetch_json',return_value={'query':{'pages':beet}}):
            self.assertEqual([p['title'] for p in server.commons('Beterraba kg','')],['File:Beetroot fresh.jpg'])
        with patch.object(server,'fetch_json',return_value={'query':{'pages':peppers}}):
            self.assertEqual([p['title'] for p in server.commons('Pimentão amarelo kg','')],['File:Yellow bell pepper isolated.jpg'])
if __name__=='__main__': unittest.main()
