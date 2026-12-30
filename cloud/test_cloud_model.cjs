/* Local VM integration for the private synchronization adapter. No real network. */
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const fixture=process.argv[2];if(!fixture)throw Error('Use synthetic or local private migration JSON, never commit it.');
const code=fs.readFileSync(require('path').join(__dirname,'../web/cloud.js'),'utf8');
const source=JSON.parse(fs.readFileSync(fixture,'utf8'));let db=null,assets=new Map(),writes=0;
const clone=x=>JSON.parse(JSON.stringify(x));
function context(){
 const nodes=new Map();function $id(k){if(!nodes.has(k))nodes.set(k,{hidden:false,style:{},textContent:'',value:'',files:[],append(){},checkValidity(){return true}});return nodes.get(k)}
 const res=(x,status=200)=>new Response(JSON.stringify(x),{status});
 const fake=async(raw,opts={})=>{
  const u=new URL(raw),m=opts.method||'GET';assert.equal(u.hostname,'mock.supabase.co');
  if(u.pathname==='/auth/v1/user')return res({id:'uid',email:'test@example.invalid'});
  if(u.pathname==='/rest/v1/ikeda_members')return res([{email:'test@example.invalid',role:'admin'}]);
  if(u.pathname==='/rest/v1/ikeda_workspace'){
   if(m==='GET')return res(db?[db]:[]);
   const b=JSON.parse(opts.body);
   if(m==='PATCH'&&Number(u.searchParams.get('revision').slice(3))!==db.revision)return res([]);
   if(m==='POST'&&db)return res({},409);db=b;writes++;return res([db])
  }
  if(u.pathname.startsWith('/storage/v1/object/')){
   const key=u.pathname.split('/').at(-1);
   if(m==='POST'){if(assets.has(key))return res({},409);assets.set(key,new Uint8Array(opts.body));return res({})}
   return assets.has(key)?new Response(assets.get(key)):res({},404)
  }
  throw Error('Unexpected '+raw)
 };
 const document={querySelector:$id,createElement:()=>({style:{},append(){},textContent:''}),head:{append(){}},body:{append(){}}};
 const window={IKEDA_CONFIG:{url:'https://mock.supabase.co',key:'test',site:'https://example.invalid/'},fetch:fake};
 const sessionStorage={getItem(){return null},setItem(){},removeItem(){}};
 const sandbox={window,document,sessionStorage,location:{hash:'#access_token=fake&refresh_token=fake&expires_in=3600',pathname:'/'},history:{replaceState(){}},URL,URLSearchParams,Response,crypto:webcrypto,atob,btoa,Uint8Array,Map,Set,Date,console,Blob,JSON,setTimeout,clearTimeout};
 vm.createContext(sandbox);vm.runInContext(code,sandbox);return {window,$id}
}
async function until(fn){for(let i=0;i<200;i++){if(fn())return;await new Promise(r=>setTimeout(r,20))}throw Error('Timeout')}
(async()=>{
 const a=context();await until(()=>a.$id('#cloud-status').textContent.startsWith('Primeiro acesso'));
 a.$id('#cloud-file').files=[{size:fs.statSync(fixture).size,text:async()=>JSON.stringify(source)}];
 await a.$id('#cloud-upload').onclick();assert.equal(db.revision,1);assert(assets.size>=7);assert(!JSON.stringify(db.payload).includes('data:font/ttf'));assert(!Array.isArray(db.payload.state.assets));assert(a.window.IkedaCloud.actor);
 const b=context();try{await until(()=>!!b.window.IkedaCloud.actor)}catch(e){console.log('Second session:',b.$id('#cloud-status').textContent);throw e}
 let s=a.window.IkedaCloud.storage;s.setItem('ikeda-photo-quality-v1','{"minimum":86}');await a.window.IkedaCloud.commit();assert.equal(db.revision,2);
 b.window.IkedaCloud.storage.setItem('ikeda-photo-quality-v1','{"minimum":87}');
 await assert.rejects(b.window.IkedaCloud.commit(),/Outra pessoa/);assert.equal(db.revision,2);assert.equal(db.payload.settings['ikeda-photo-quality-v1'].minimum,86);
 const backup=JSON.parse(a.window.IkedaCloud.storage.getItem('ikeda-campaigns-v6'));assert.equal(Object.keys(backup.campaigns).length,Object.keys(source.state.campaigns).length);
 const prior=db.payload.state.campaigns[backup.activeId].doc.products[0].image;
 const copy=clone(backup);copy.assets.unshift(source.state.assets[0]);for(const c of Object.values(copy.campaigns))for(const p of c.doc.products)p.image++;
 s.setItem('ikeda-campaigns-v6',JSON.stringify(copy));await a.window.IkedaCloud.commit();assert.equal(db.payload.state.campaigns[backup.activeId].doc.products[0].image,prior);
 console.log('PASS: private asset archive and hash, import/reload, concurrent revision rejection, stable product photo references, original data retained. Writes:',writes)
})().catch(e=>{console.error(e);process.exit(1)})
