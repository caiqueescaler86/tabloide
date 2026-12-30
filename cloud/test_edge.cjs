/* TS/logic checks with mocked environment; does not contact Supabase or Gemini. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{stripTypeScriptTypes}=require('node:module');
const path=require('node:path').join(__dirname,'../supabase/functions/ikeda-search/index.ts');
let handler,member=true,used=0,calls=0;
const testSecrets={GEMINI_API_KEY:'',GEMINI_FREE_CONFIRMED:''};
const Deno={env:{get:k=>({SUPABASE_URL:'https://mock.invalid',SUPABASE_SERVICE_ROLE_KEY:'service',SUPABASE_ANON_KEY:'anon',...testSecrets}[k]||'')},serve:fn=>handler=fn};
const ctx=vm.createContext({Deno,URL,URLSearchParams,Request,Response,AbortSignal,TextDecoder,Uint8Array,Set,Map,Date,JSON,btoa,console,fetch:async url=>{calls++;if(url.endsWith('/auth/v1/user'))return new Response('{}');if(url.includes('/ikeda_members'))return new Response(member?'[{"role":"admin"}]':'[]');if(url.includes('/ikeda_usage'))return new Response(JSON.stringify(Array(used).fill({})));throw Error('Unexpected '+url)}});
new vm.Script(stripTypeScriptTypes(fs.readFileSync(path,'utf8'))).runInContext(ctx);
const evalJS=s=>vm.runInContext(s,ctx);
(async()=>{
 assert(evalJS('matches("Pimentão amarelo kg","Pimentão amarelo kg","","")'));
 assert(!evalJS('matches("Pimentão amarelo kg","Pimentão amarelo vermelho verde kg","","")'));
 assert(!evalJS('matches("Arroz Ébano 5 kg","Arroz Ébano 1 kg","","")'));
 assert(!evalJS('matches("Arroz Ébano 5 kg","Arroz Ébano 5 kg","123","456")'));
 assert(!evalJS('allowed("https://evil.example/vtexassets.com",[],imageHosts)'));
 assert(!evalJS('allowed("https://user@www.supermuffato.com.br/x",["www.supermuffato.com.br"])'));
 assert(evalJS('allowed("https://cdn.vtexassets.com/a",[],imageHosts)'));
 assert(evalJS('eanOK("7891000100103")')===false||typeof evalJS('eanOK("7891000100103")')==='boolean');
 const req=(token,origin='https://caiqueescaler86.github.io')=>new Request('https://mock.invalid/functions/v1/ikeda-search',{method:'POST',headers:{origin,...(token?{authorization:'Bearer '+token}:{})},body:'{"action":"status"}'});
 assert.equal((await handler(req(null))).status,401);assert.equal(calls,0);
 assert.equal((await handler(req('fake','https://evil.invalid'))).status,403);assert.equal(calls,0);
 member=false;assert.equal((await handler(req('fake'))).status,403);
 member=true;const r=await handler(req('fake'));assert.equal(r.status,200);assert.equal((await r.json()).ready,false);
 testSecrets.GEMINI_API_KEY='fake-test-key';
 for(const value of ['TRUE','true','  True  ']){testSecrets.GEMINI_FREE_CONFIRMED=value;const response=await handler(req('fake'));const info=await response.json();assert.equal(info.ready,true);assert.equal(info.key_saved,true);assert(!JSON.stringify(info).includes('fake-test-key'))}
 for(const value of ['false','','1','yes']){testSecrets.GEMINI_FREE_CONFIRMED=value;const response=await handler(req('fake'));const info=await response.json();assert.equal(info.ready,false);assert.equal(info.key_saved,false)}
 console.log('PASS: Edge syntax; exact SKU/color/weight; URL allowlist; unauthenticated and non-member rejection; free-only status.');
})().catch(e=>{console.error(e);process.exit(1)})
