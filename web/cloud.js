'use strict';
(() => {
 const C=window.IKEDA_CONFIG, nativeFetch=window.fetch.bind(window), $=s=>document.querySelector(s);
 const status=t=>$('#cloud-status').textContent=t;
 const keys=['ikeda-prompts-v5','ikeda-photo-quality-v1','ikeda-visual-templates-v8'];
 const stateKey='ikeda-campaigns-v6', mem=new Map(), savedAssets=new Map(), fetchedAssets=new Map();
 const safeJSON=x=>JSON.stringify(x);
 const canonical=x=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
 const assetRe=/^ikeda:([a-f0-9]{64}\.(png|jpg|webp|ttf))$/;
 const dataRe=/^data:(image\/(?:png|jpeg|webp)|font\/ttf);base64,([A-Za-z0-9+/=]+)$/;
 const empty='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jVWsAAAAASUVORK5CYII=';
 let session=null,revision=0,workspace=null,bundle=null,membership=null,app=null,queue=Promise.resolve(),lastEncoded='',conflict=false;
 const storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
 function response(data,code=200){return new Response(JSON.stringify(data),{status:code,headers:{'Content-Type':'application/json'}})}
 async function json(res){const data=await res.json().catch(()=>({}));if(!res.ok)throw Error(data.msg||data.message||data.error_description||data.error||'O servidor não respondeu ('+res.status+').');return data}
 function saveSession(s){session=s;sessionStorage.setItem('ikeda-session-v17',JSON.stringify(s))}
 async function authToken(){
  if(!session)throw Error('Entre novamente.');
  if(Date.now()/1000>Number(session.expires_at||0)-60&&session.refresh_token){
   if(!authToken.pending)authToken.pending=(async()=>{let d=await json(await nativeFetch(C.url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:C.key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:session.refresh_token})}));saveSession({...d,expires_at:Math.floor(Date.now()/1000)+d.expires_in});})().finally(()=>authToken.pending=null);
   await authToken.pending;
  }return session.access_token
 }
 async function call(path,opts={}){
  const token=await authToken();return nativeFetch(C.url+path,{...opts,headers:{apikey:C.key,Authorization:'Bearer '+token,...opts.headers},cache:'no-store'})
 }
 async function signOut(){
  try{if(session)await call('/auth/v1/logout',{method:'POST'})}catch{}
  sessionStorage.removeItem('ikeda-session-v17');location.replace(location.pathname)
 }
 const digest=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
 function validSignature(bytes,ext){
  return ext==='png'?bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71:ext==='jpg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:ext==='webp'?String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP':bytes[0]===0&&bytes[1]===1&&bytes[2]===0&&bytes[3]===0;
 }
 async function uploadData(data){
  if(data===empty)return data;
  if(savedAssets.has(data))return savedAssets.get(data);
  const match=dataRe.exec(data);if(!match)throw Error('Imagem ou fonte inválida no acervo.');
  const mime=match[1],ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','font/ttf':'ttf'}[mime];
  if(match[2].length>8000000)throw Error('Arquivo acima do limite de 6 MB.');
  const bytes=Uint8Array.from(atob(match[2]),c=>c.charCodeAt(0));if(!validSignature(bytes,ext))throw Error('Arquivo de imagem ou fonte inválido.');
  const path=await digest(bytes)+'.'+ext;
  // Never replace private originals. A duplicate is accepted only after read-back/hash.
  const res=await call('/storage/v1/object/ikeda-assets/'+path,{method:'POST',headers:{'Content-Type':mime,'x-upsert':'false'},body:bytes});
  if(!res.ok){const existing=await call('/storage/v1/object/authenticated/ikeda-assets/'+path);if(!existing.ok||await digest(await existing.arrayBuffer())!==path.split('.')[0])throw Error('Não foi possível salvar no acervo privado. Confira a franquia de armazenamento.')}
  const ref='ikeda:'+path;savedAssets.set(data,ref);fetchedAssets.set(ref,data);return ref
 }
 async function encode(x){
  if(typeof x==='string'){
   if(dataRe.test(x))return uploadData(x);
   if(x.startsWith('/api/photo-asset/'))throw Error('O arquivo ainda referencia uma foto local. Exporte novamente pela v17 local.');
   return x
  }
  if(Array.isArray(x)){const a=[];for(const v of x)a.push(await encode(v));return a}
  if(x&&typeof x==='object'){const entries=[];for(const [k,v] of Object.entries(x))entries.push([k,await encode(v)]);return Object.fromEntries(entries)}
  return x
 }
 async function downloadRef(ref){
  if(fetchedAssets.has(ref))return fetchedAssets.get(ref);
  const m=assetRe.exec(ref);if(!m)throw Error('Referência de acervo inválida.');
  const r=await call('/storage/v1/object/authenticated/ikeda-assets/'+m[1]);if(!r.ok)throw Error('Arquivo privado ausente. Não foi possível abrir o acervo.');
  const bytes=new Uint8Array(await r.arrayBuffer()),ext=m[1].split('.')[1];if(await digest(bytes)!==m[1].split('.')[0]||!validSignature(bytes,ext))throw Error('Arquivo corrompido.');
  const mime={png:'image/png',jpg:'image/jpeg',webp:'image/webp',ttf:'font/ttf'}[ext];
  let b='';for(let i=0;i<bytes.length;i+=8192)b+=String.fromCharCode(...bytes.slice(i,i+8192));
  const data='data:'+mime+';base64,'+btoa(b);fetchedAssets.set(ref,data);savedAssets.set(data,ref);return data
 }
 async function decode(x){
  if(typeof x==='string'&&assetRe.test(x))return downloadRef(x);
  if(Array.isArray(x)){let a=[];for(const v of x)a.push(await decode(v));return a}
  if(x&&typeof x==='object'){const e=[];for(const [k,v] of Object.entries(x))e.push([k,await decode(v)]);return Object.fromEntries(e)}
  return x
 }
 function validate(p){
  if(p?.schema!==17||!p.bundle||!p.state||!p.settings)throw Error('Selecione Ikeda_Migracao_v17.json exportado pelo Estúdio local.');
  const b=p.bundle;
  if(!Array.isArray(b.seed?.products)||![9,12,15].includes(b.seed.products.length)||!b.art||!Array.isArray(b.prompts)||!b.config||!b.fonts)throw Error('Acervo incompleto.');
  for(const key of ['hero','footer','weekly','refFeira','refGeneral','refSaudavel','refChurrasco'])if(!dataRe.test(b.art[key]||''))throw Error('Arte ausente: '+key);
  if(!p.state.campaigns||!Array.isArray(p.state.assets)||!p.state.campaigns[p.state.activeId]||!Object.keys(p.state.campaigns).length)throw Error('Campanhas ausentes.');
  for(const [id,c] of Object.entries(p.state.campaigns)){
   if(!/^[a-z0-9-]{1,120}$/.test(id)||id!==c.id||!['irapuru','segunda'].includes(c.store)||!Array.isArray(c.doc?.products)||![9,12,15].includes(c.doc.products.length)||!Array.isArray(c.events)||!Array.isArray(c.history)||!Array.isArray(c.incidents))throw Error('Campanha inválida: '+id);
   for(const x of c.doc.products)if(!Number.isInteger(x.image)||x.image<0||x.image>=p.state.assets.length||typeof x.name!=='string'||!Number.isInteger(x.id)||x.id<1||x.id>15)throw Error('Produto inválido na campanha '+id);
  }
  for(const name of ['Display','Italic','Stripe','Footer']){
   if(typeof b.fonts[name]!=='string'||!(/^[A-Za-z0-9+/=]+$/.test(b.fonts[name])||dataRe.test(b.fonts[name])))throw Error('Fonte ausente: '+name);
   if(!b.fonts[name].startsWith('data:'))b.fonts[name]='data:font/ttf;base64,'+b.fonts[name];
  }
  return p
 }
 function unpackForDB(s){
  const assets=s.assets;
  for(const c of Object.values(s.campaigns))for(const p of c.doc.products)p.image=assets[p.image]||empty;
  for(const p of Object.values(s.catalog||{}))p.image=assets[p.image]||empty;
  delete s.assets;
 }
 function packFromDB(s){
  if(Array.isArray(s.assets))return;
  const assets=[],map=new Map();const pack=p=>{const img=p.image||empty;if(!map.has(img)){map.set(img,assets.length);assets.push(img)}p.image=map.get(img)};
  for(const c of Object.values(s.campaigns))for(const p of c.doc.products)pack(p);
  for(const p of Object.values(s.catalog||{}))pack(p);
  s.assets=assets;
 }
 async function write(p,initial=false){
  if(conflict)throw Error('Outra pessoa atualizou o banco. Exporte sua sessão, recarregue a página e confira antes de editar.');
  const encoded=await encode(p); unpackForDB(encoded.state); const fingerprint=canonical(encoded);
  if(!initial&&fingerprint===lastEncoded)return;
  const body={id:1,revision:initial?1:revision+1,payload:encoded};
  const r=await call('/rest/v1/ikeda_workspace'+(initial?'':'?id=eq.1&revision=eq.'+revision),{method:initial?'POST':'PATCH',headers:{'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify(body)});
  const result=await json(r);
  if(!Array.isArray(result)||result.length!==1){conflict=true;throw Error('Outra pessoa salvou alterações. Seus dados não foram sobrescritos no banco. Exporte sua sessão e recarregue.')}
  revision=result[0].revision;lastEncoded=fingerprint;workspace=p;
 }
 function snapshot(){
  return {schema:17,bundle,state:JSON.parse(storage.getItem(stateKey)||JSON.stringify(workspace.state)),settings:Object.fromEntries(keys.filter(k=>mem.has(k)).map(k=>[k,JSON.parse(mem.get(k))]))};
 }
 function commit(){
  const p=snapshot();
  const pending=queue.then(()=>write(p));queue=pending.catch(()=>{});return pending
 }
 async function apiFetch(path,opts={}){
  if(path==='/api/photo-archive'){
   try{let b=JSON.parse(opts.body);await uploadData(b.original);await uploadData(b.treated);return response(b)}catch(e){return response({error:e.message},400)}
  }
  if(path.startsWith('/api/')){
   if(path==='/api/vision-config')return response({error:'Configure GEMINI_API_KEY no painel de segredos do Supabase. Não envie a chave pelo navegador.'},403);
   let action={'/api/search-photo':'search','/api/vision-status':'status','/api/vision-test':'test'}[path];
   if(!action)return response({error:'Operação indisponível no modo web.'},404);
   const body={action,...(opts.body?JSON.parse(opts.body):{})};
   return call('/functions/v1/ikeda-search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:opts.signal})
  }
  // Existing direct image link preview; no auth is ever sent to the source.
  return nativeFetch(path,opts)
 }
 function onReady(handlers){
  app=handlers;const nav=$('.nav');
  const add=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;nav.append(b);b.onclick=fn;return b};
  add('Exportar backup',async()=>{
   try{const data={...snapshot(),state:JSON.parse(JSON.stringify(app.getState()))};const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));let a=document.createElement('a');a.href=url;a.download='Ikeda_Migracao_v17.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);app.toast('Backup privado exportado. Inclui as alterações desta sessão, mesmo não sincronizadas.')}catch(e){app.toast(e.message)}
  });
  add('Atualizar dados',async()=>{if(app.isDirty()&&!confirm('Existem alterações não salvas. Descartá-las e recarregar?'))return;location.reload()});
  add('Auditoria do banco',async()=>{
   try{const rows=await json(await call('/rest/v1/ikeda_audit?select=revision,actor_email,recorded_at,changes&order=revision.desc&limit=30'));
    const d=document.createElement('dialog');d.className='dialog';const title=document.createElement('h2');title.textContent='Auditoria · últimas 30 revisões';d.append(title);
    for(const r of rows){let p=document.createElement('p');p.textContent='v'+r.revision+' · '+r.actor_email+' · '+new Date(r.recorded_at).toLocaleString('pt-BR')+' · '+(r.changes.kind==='import'?'Migração histórica':r.changes.campaigns.length+' campanha(s) alterada(s)')+(r.changes.library_changed?' · Biblioteca alterada':'');d.append(p)}
    const b=document.createElement('button');b.textContent='Fechar';b.onclick=()=>d.close();d.append(b);d.onclose=()=>d.remove();document.body.append(d);d.showModal();
   }catch(e){app.toast(e.message)}
  });
  // The provider key is never typed on Pages.
  for(const id of ['vision-key','vision-free','vision-save','vision-disable']){let el=$('#'+id);if(el){el.hidden=true;el.style.display='none';if(el.previousElementSibling?.tagName==='LABEL')el.previousElementSibling.hidden=true}}
  const keyLabel=document.querySelector('label[for="vision-key"]');if(keyLabel)keyLabel.hidden=true;
  const info=$('#vision-storage');if(info)info.title='Gerencie a chave pelo painel Supabase Edge Function Secrets.';
 }
 async function start(data){
  workspace=validate(data);bundle=workspace.bundle;
  for(const [k,v] of Object.entries(workspace.settings))if(keys.includes(k))storage.setItem(k,safeJSON(v));
  storage.setItem(stateKey,safeJSON(workspace.state));
  $('#seed').textContent=safeJSON(bundle.seed);$('#art-assets').textContent=safeJSON(bundle.art);$('#prompt-seed').textContent=safeJSON(bundle.prompts);$('#local-settings').textContent=safeJSON(bundle.config);
  let style=document.createElement('style');style.textContent=Object.entries(bundle.fonts).map(([n,uri])=>'@font-face{font-family:"Ikeda '+n+'";src:url('+uri+') format("truetype");font-display:swap}').join('\n');document.head.append(style);
  // Only official Auth response sets actor, no fake PIN login.
  let u=await json(await call('/auth/v1/user'));window.IkedaCloud.actor={id:u.id,name:u.email,role:membership.role==='admin'?'manager':'editor'};
  $('#cloud-gate').hidden=true;$('#cloud-layout').hidden=false;$('#cloud-layout').style.display='';
  const script=document.createElement('script');script.src='app.js';script.onerror=()=>{status('Não foi possível abrir o Estúdio.');$('#cloud-gate').hidden=false;$('#cloud-layout').style.display='none'};document.body.append(script)
 }
 async function authenticated(){
  $('#cloud-login').hidden=true;$('#cloud-logout').hidden=false;status('Verificando acesso…');
  const rows=await json(await call('/rest/v1/ikeda_members?select=email,role'));
  if(rows.length!==1)throw Error('Seu e-mail não está autorizado. Solicite acesso ao administrador.');
  membership=rows[0];
  const work=await json(await call('/rest/v1/ikeda_workspace?id=eq.1&select=revision,payload'));
  if(work.length){revision=work[0].revision;lastEncoded=canonical(work[0].payload);status('Carregando campanhas e acervo privado…');const decoded=await decode(work[0].payload);packFromDB(decoded.state);await start(decoded)}
  else if(membership.role==='admin'){$('#cloud-import').hidden=false;status('Primeiro acesso: importe o backup do Estúdio local.')}
  else status('Aguarde o administrador importar o acervo.');
 }
 $('#cloud-logout').onclick=signOut;
 $('#cloud-enter').onclick=async()=>{
  const email=$('#cloud-email').value.trim();if(!email||!$('#cloud-email').checkValidity()){status('Informe seu e-mail.');return}
  const b=$('#cloud-enter');b.disabled=true;status('Enviando link…');
  try{await json(await nativeFetch(C.url+'/auth/v1/otp?redirect_to='+encodeURIComponent(C.site),{method:'POST',headers:{apikey:C.key,'Content-Type':'application/json'},body:JSON.stringify({email,create_user:false})}));status('Confira o link no seu e-mail. Se não chegar, solicite ao administrador um convite.')}catch(e){status(e.message)}finally{b.disabled=false}
 };
 $('#cloud-upload').onclick=async()=>{
  const f=$('#cloud-file').files[0];if(!f){status('Selecione o arquivo exportado.');return}
  if(f.size>150000000){status('Arquivo acima de 150 MB. Divida o acervo antes de migrar.');return}
  const b=$('#cloud-upload');b.disabled=true;
  try{status('Validando arquivo…');const p=validate(JSON.parse(await f.text()));status('Enviando o acervo privado e gravando a primeira revisão. Aguarde…');await write(p,true);await start(p)}
  catch(e){status('Importação interrompida: '+e.message);b.disabled=false}
 };
 window.IkedaCloud={storage,apiFetch,commit,onReady,signOut,actor:null};
 (async()=>{
  if(!C.url||!C.key){$('#cloud-enter').disabled=true;status('Publicação preparada. O administrador ainda precisa conectar o Supabase.');return}
  try{
   const hash=new URLSearchParams(location.hash.slice(1));
   if(hash.get('access_token')){
    saveSession({access_token:hash.get('access_token'),refresh_token:hash.get('refresh_token'),expires_at:Math.floor(Date.now()/1000)+Number(hash.get('expires_in')||3600)});
    history.replaceState(null,'',location.pathname)
   }else{session=JSON.parse(sessionStorage.getItem('ikeda-session-v17')||'null')}
   if(session)await authenticated()
  }catch(e){status(e.message);$('#cloud-logout').hidden=false}
 })();
})();
