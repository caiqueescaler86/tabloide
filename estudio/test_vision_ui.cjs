// Local interface-state regression: no network, credentials, private acervo or dependencies.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const app=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
const source=app.slice(app.indexOf('let visionState=null'),app.indexOf('function applyVisionMeta('));
const ids={},node=id=>ids[id]??(ids[id]={textContent:'',value:'',checked:false,disabled:false,open:false,showModal(){this.open=true;},close(){this.open=false;}});
let stored={configured:false,key_saved:false,ready:false,connection:'unchecked',used:0,limit:20,message:'IA não configurada'},fail=false,postCount=0;
const context=vm.createContext({$:node,webSearchHosted:()=>true,editable:()=>true,doc:{products:[]},webNeedsVision:()=>false,webSearchTask:null,toast(){},
 fetch:async(url,opts)=>{
  if(url==='/api/vision-status')return {ok:true,json:async()=>({...stored})};
  postCount++;
  if(fail)return {ok:false,json:async()=>({error:'Falha na gravação'})};
  if(url==='/api/vision-config'){
   const data=JSON.parse(opts.body);
   stored=data.disable?{configured:false,key_saved:false,ready:false,connection:'unchecked',used:0,limit:20,message:'IA não configurada'}:
    {configured:true,key_saved:true,ready:true,connection:'unchecked',saved_at:1798580000,used:0,limit:20,message:'Chave salva · conexão ainda não testada'};
  }else if(url==='/api/vision-test'){
   stored={...stored,connection:'verified',checked_at:1798580500,message:'Chave salva · acesso ao modelo verificado'};
  }
  return {ok:true,json:async()=>({...stored})};
 }});
vm.runInContext(source,context);const run=x=>vm.runInContext(x,context);
(async()=>{
 assert.equal(await run('refreshVisionState()'),true);
 await run('openVisionConfig();refreshVisionState()');assert(node('#vision-dialog').open);
 assert(node('#vision-test').disabled);
 node('#vision-key').value='SYNTHETIC_TEST_ONLY';node('#vision-free').checked=true;fail=true;
 await run('saveVisionConfig()');assert.equal(node('#vision-key').value,'SYNTHETIC_TEST_ONLY');assert.match(node('#vision-message').textContent,/Falha/);
 fail=false;await run('saveVisionConfig()');
 assert(node('#vision-dialog').open);assert.equal(node('#vision-key').value,'');
 assert(!node('#vision-test').disabled);assert.match(node('#vision-info').textContent,/Chave salva/);
 assert.match(node('#vision-message').textContent,/gravada com sucesso/);
 run('closeVisionConfig();visionState=null');await run('openVisionConfig();refreshVisionState()');
 assert(node('#vision-free').checked);assert.match(node('#vision-storage').textContent,/registrada/);
 assert.equal(node('#vision-key').value,'');assert.equal(postCount,2);
 await run('testVisionConnection()');assert.match(node('#vision-info').textContent,/acesso ao modelo verificado/);
 run('closeVisionConfig();visionState=null');await run('openVisionConfig();refreshVisionState()');
 assert.match(node('#vision-info').textContent,/verificado/);
 context.fetch=async()=>{throw Error('offline')};await run('refreshVisionState()');assert.match(node('#vision-info').textContent,/Não foi possível verificar/);
 assert(node('#vision-test').disabled);
 console.log('Vision UI: saved/reopened, failures, blank password, test persistence, no automatic API test: passed.');
})().catch(e=>{console.error(e);process.exit(1)});
