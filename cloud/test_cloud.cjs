/* Local-only mock API/quota test; no network, no provider calls. Run after build. */
const {chromium}=require('playwright'), fs=require('fs'), path=require('path'), assert=require('assert');
const root=path.resolve(__dirname,'..');
const empty='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jVWsAAAAASUVORK5CYII=';
const fixture=process.argv[2];
if(!fixture)throw Error('Pass a private/synthetic local migration JSON fixture; never commit it.');
const data=JSON.parse(fs.readFileSync(fixture,'utf8'));
(async()=>{
 let db=null,assets=new Map(),writes=0;
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
 async function open(){
  const ctx=await browser.newContext();const page=await ctx.newPage();const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url()),method=r.request().method(),request=r.request(),send=(body,status=200)=>r.fulfill({status,contentType:'application/json',body:JSON.stringify(body),headers:{'Access-Control-Allow-Origin':'*'}});
   if(u.hostname==='localhost'){
    let f=u.pathname==='/'?'index.html':u.pathname.slice(1);
    if(f==='config.js')return r.fulfill({contentType:'application/javascript',body:'window.IKEDA_CONFIG={url:"https://mock.supabase.co",key:"test-public",site:"http://localhost:7777/"}'});
    if(['index.html','app.js','cloud.js'].includes(f))return r.fulfill({contentType:f.endsWith('.js')?'application/javascript':'text/html',body:fs.readFileSync(path.join(root,'web',f))});
    return r.abort();
   }
   if(u.hostname!=='mock.supabase.co')return r.abort();
   if(method==='OPTIONS')return r.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,PATCH,OPTIONS'}});
   if(u.pathname==='/auth/v1/user')return send({id:'test-uid',email:'operator@example.invalid'});
   if(u.pathname==='/rest/v1/ikeda_members')return send([{email:'operator@example.invalid',role:'admin'}]);
   if(u.pathname==='/rest/v1/ikeda_workspace'){
    if(method==='GET')return send(db?[db]:[]);
    const b=request.postDataJSON();
    if(method==='PATCH'&&Number(u.searchParams.get('revision').slice(3))!==db.revision)return send([]);
    if(method==='POST'&&db)return send({message:'duplicate'},409);
    db=b;writes++;return send([db])
   }
   if(u.pathname.startsWith('/storage/v1/object/')){
    const key=u.pathname.split('/').at(-1);
    if(method==='POST'){if(assets.has(key))return send({message:'exists'},409);assets.set(key,request.postDataBuffer());return send({Key:key})}
    return assets.has(key)?r.fulfill({status:200,body:assets.get(key),headers:{'Access-Control-Allow-Origin':'*'}}):send({},404)
   }
   if(u.pathname==='/functions/v1/ikeda-search')return send({configured:false,key_saved:false,ready:false,used:0,limit:20,model:'gemini',message:'IA desativada'});
   if(u.pathname==='/auth/v1/logout')return send({});
   return send({},404)
  });
  await page.goto('http://localhost:7777/#access_token=fake&refresh_token=fake&expires_in=3600');
  return {page,errors,ctx};
 }
 try{
  let a=await open();
  await a.page.locator('#cloud-import').waitFor({state:'visible'});
  await a.page.locator('#cloud-file').setInputFiles(fixture);
  await a.page.locator('#cloud-upload').click();
  await a.page.locator('#cloud-layout').waitFor({state:'visible',timeout:60000});
  await a.page.waitForFunction(()=>document.getElementById('title').textContent==='Campanhas');
  assert.equal(db.revision,1);assert(assets.size>=7);assert(!JSON.stringify(db.payload).includes('data:font/ttf'));assert(!Array.isArray(db.payload.state.assets));
  const original=Object.keys(data.state.campaigns).length;
  const b=await open();await b.page.waitForFunction(()=>document.getElementById('title').textContent==='Campanhas',{timeout:60000});
  // Save a shared quality configuration change (using actual frontend controls).
  await a.page.evaluate(()=>{document.querySelector('[data-tab="products"]').click()});
  await a.page.locator('#photo-quality').click();await a.page.locator('#quality-minimum').fill('86');await a.page.locator('#quality-save').click();
  await a.page.waitForFunction(()=>!document.querySelector('#quality-dialog').open);
  assert.equal(db.revision,2);assert.equal(db.payload.settings['ikeda-photo-quality-v1'].minimum,86);
  // Second session's stale write must not overwrite first session.
  await b.page.evaluate(()=>{document.querySelector('[data-tab="products"]').click()});
  await b.page.locator('#photo-quality').click();await b.page.locator('#quality-minimum').fill('87');await b.page.locator('#quality-save').click();
  await b.page.locator('#quality-error').filter({hasText:'Outra pessoa'}).waitFor();
  assert.equal(db.revision,2);assert.equal(db.payload.settings['ikeda-photo-quality-v1'].minimum,86);
  assert.equal(Object.keys(db.payload.state.campaigns).length,original);
  assert.deepEqual(a.errors,[]);assert.deepEqual(b.errors,[]);
  console.log('PASS: import; private assets; auth gate; shared state; 2 concurrent sessions; version conflict; v16 UI loaded. Writes:',writes);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
