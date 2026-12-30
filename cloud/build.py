"""Build a public frontend from the existing local UI without embedding private data."""
from pathlib import Path
import re, json
root=Path(__file__).resolve().parents[1]
src=(root/'estudio/app.js').read_text()
# Do not include local export controls in cloud build.
src=src.split('// Appended to the existing local v16/v17 frontend.')[0]
def replace(a,b):
 global src
 if src.count(a)!=1: raise ValueError(f'Expected unique patch: {a[:100]} count={src.count(a)}')
 src=src.replace(a,b)
replace("'use strict';","'use strict';\nconst localStorage=window.IkedaCloud.storage; const fetch=window.IkedaCloud.apiFetch;")
replace("let actor={id:'operador',name:'Operador de teste',role:'editor'}","let actor=window.IkedaCloud.actor")
replace("const webSearchHosted=()=>typeof location!=='undefined'&&typeof location.protocol==='string'&&location.protocol==='http:'&&location.hostname==='127.0.0.1'&&location.port==='8765';","const webSearchHosted=()=>true;")
replace("if(demo){if(action==='save'){registerCatalog(c().doc);registerCatalog(a.doc)}if(action==='confirm')registerCatalog(doc);demoAct(a);persistCampaigns();load({actor,stores:demoState})}", """if(demo){const before=clone(demoState),cache=clone(catalogCache);
 try{if(action==='save'){registerCatalog(c().doc);registerCatalog(a.doc)}if(action==='confirm')registerCatalog(doc);demoAct(a);persistCampaigns();await window.IkedaCloud.commit();load({actor,stores:demoState})}
 catch(e){demoState=before;state=demoState;catalogCache=cache;persistCampaigns();throw e}}""")
replace("if(await save())await act('confirm')", "const reason=prompt('Motivo da aprovação:', 'Preços, fotos, validade e arte conferidos.');if(!reason?.trim())return;if(await save())await act('confirm',{reason:reason.trim().slice(0,500)})")
replace("reason:'Confirmação direta',detail:[]", "reason:a.reason||'Confirmação direta',detail:[]")
# No network write on navigation alone; initial UI save route commits explicitly.
replace("let stored=persistCampaigns();$('#campaign-dialog').close();render();if(generateAfter)openGenerator();toast((source?", """let stored=persistCampaigns();try{await window.IkedaCloud.commit()}catch(e){delete demoState[id];activeId=Object.keys(demoState)[0];store=c().store;doc=clone(c().doc);persistCampaigns();$('#new-error').textContent=e.message;return}$('#campaign-dialog').close();render();if(generateAfter)openGenerator();toast((source?""")
replace("$('#switch').onclick=async()=>{if(dirty&&!await save())return;$('#pin').value='';$('#login-error').textContent='';$('#login').showModal()};","$('#switch').onclick=async()=>{if(dirty&&!await save())return;await window.IkedaCloud.signOut()};")
replace("$('#sign-in').onclick=async()=>{let user=$('#login-user').value,pin=$('#pin').value;try{if(demo){if(pin!==(user==='gerente'?'4321':'1234'))throw Error('Senha de teste incorreta.');load({actor:{id:user,name:user==='gerente'?'Gerente de teste':'Operador de teste',role:user==='gerente'?'manager':'editor'},stores:demoState})}else load(await request('/api/login',{user,pin}));$('#login').close()}catch(e){$('#login-error').textContent=e.message}};","$('#sign-in').onclick=()=>{};")
replace("if(demo)load({actor,stores:demoState});else{request('/api/state').then(load).catch(()=>{$('#login').showModal()})}","load({actor,stores:demoState});")
replace("Mockup · dados somente neste navegador","Banco compartilhado · alterações salvas no Supabase")
replace("Mockup · armazenamento indisponível; dados apenas nesta sessão","Alterações locais ainda não sincronizadas")
replace("Chave registrada neste computador","Chave configurada no servidor")
replace("Verificando arquivo local…","Verificando configuração no servidor…")
replace("let data=await res.json();\n  if(!localPhotoPath(data.original)||!localPhotoPath(data.treated))throw Error('Acervo indisponível');","let data=await res.json();\n  if(!/^data:image\\//.test(data.original)||!/^data:image\\//.test(data.treated))throw Error('Acervo indisponível');") if False else None
replace("if(!localPhotoPath(data.original)||!localPhotoPath(data.treated))throw Error('Acervo indisponível');","if(!/^data:image\\//.test(data.original)||!/^data:image\\//.test(data.treated))throw Error('Acervo indisponível');")
# Explicit server persistence for independent shared libraries.
replace("function saveQualitySettings(){","async function saveQualitySettings(){")
replace("photoQuality=q;$('#quality-dialog').close();","try{await window.IkedaCloud.commit()}catch(e){$('#quality-error').textContent=e.message;return}photoQuality=q;$('#quality-dialog').close();")
replace("else{let out=await request('/api/prompts',data);library=out.prompts}$('#prompt-dialog').close();","else{let out=await request('/api/prompts',data);library=out.prompts}await window.IkedaCloud.commit();$('#prompt-dialog').close();")
replace("$('#visual-template-save').onclick=()=>{","$('#visual-template-save').onclick=async()=>{")
replace("$('#visual-template-dialog').close();applyVisualTemplate(t.id);","try{await window.IkedaCloud.commit()}catch(e){$('#visual-template-error').textContent=e.message;return}$('#visual-template-dialog').close();applyVisualTemplate(t.id);")
replace("$('#generator-save-prompt').onclick=()=>{","$('#generator-save-prompt').onclick=async()=>{")
replace("$('#generator-model').innerHTML=generatorModelOptions(p.id);$('#generator-model').value=p.id;invalidateGeneration();generatorMessage(stored?", "try{await window.IkedaCloud.commit()}catch(e){generatorMessage(e.message,true);return}$('#generator-model').innerHTML=generatorModelOptions(p.id);$('#generator-model').value=p.id;invalidateGeneration();generatorMessage(stored?")
# Show actual server config, never accept key into a public web app.
replace("$('#vision-key').value='';$('#vision-free').checked=!!visionState?.key_saved;$('#vision-message').textContent='';","$('#vision-key').value='';$('#vision-free').checked=!!visionState?.key_saved;$('#vision-message').textContent='A chave é configurada como segredo do Supabase pelo administrador.';")
# Clear signal that all existing local campaigns are imported, not new proof.
src += '''\nwindow.IkedaCloud.onReady({getState:()=>{if(!dirty)return packCampaigns();const previous=c().doc;try{c().doc=clone(doc);return packCampaigns()}finally{c().doc=previous}},isDirty:()=>dirty,save,toast});\n'''
(root/'web/app.js').write_text(src)
html=(root/'estudio/index.template.html').read_text()
for key in ("PROMPTS","SEED","ART","CONFIG"): html=html.replace('__IKEDA_'+key+'__','{}' if key!='PROMPTS' else '[]')
html=html.replace('__IKEDA_FONTS__','').replace('<script>__IKEDA_APP__</script>','<script src="config.js"></script><script src="cloud.js"></script>')
html=html.replace('Estúdio Ikeda — Promoções · Mockup v13','Estúdio Ikeda — v17')
html=html.replace('<meta charset="utf-8">', """<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src data: blob: https:; font-src data:; connect-src https:; object-src 'none'; base-uri 'none'; form-action 'none'">""")
html=html.replace('<div class="layout">','<div class="layout" hidden style="display:none" id="cloud-layout">',1)
html=html.replace('Trocar usuário','Sair').replace('Ambiente de teste','Piloto compartilhado · v17')
html=html.replace('A chave fica neste computador, fora do GitHub.','A chave fica como segredo do Supabase, fora do GitHub e do navegador.')
html=html.replace('<body>','''<body><section id="cloud-gate" style="max-width:540px;margin:10vh auto;padding:32px;background:#fff;border:1px solid #dce3ea;border-radius:16px"><h1>Estúdio Ikeda</h1><p>Entre para acessar as campanhas das lojas.</p><div id="cloud-login"><label for="cloud-email">Seu e-mail</label><input id="cloud-email" type="email" autocomplete="email" style="width:100%"><button id="cloud-enter" class="primary" style="margin-top:12px">Enviar link de acesso</button></div><div id="cloud-import" hidden><p>Importe o arquivo de migração exportado do Estúdio local. Nenhum dado do seu computador é enviado sem sua escolha.</p><input id="cloud-file" type="file" accept=".json,application/json"><button id="cloud-upload" class="primary" style="margin-top:12px">Importar acervo e campanhas</button></div><p id="cloud-status" role="status" style="white-space:pre-wrap"></p><button id="cloud-logout" hidden>Sair</button></section>''',1)
# The original HTML must contain no private content placeholders.
assert '__IKEDA_' not in html
(root/'web/index.html').write_text(html)
