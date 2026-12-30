// Appended to the existing local v16/v17 frontend. User initiates the export.
// No browser passwords, API keys or private server configuration are included.
(function(){
 const button=document.createElement('button');button.type='button';button.className='small';button.textContent='Exportar para nuvem (v17)';document.querySelector('.nav').append(button);
 button.onclick=async()=>{
  if(webSearchTask){toast('Aguarde ou pare a busca de fotos.');return}
  if(dirty&&!await save())return;
  button.disabled=true;const original=button.textContent;button.textContent='Preparando acervo…';
  try{
   let fonts={};
   const css=[...document.querySelectorAll('style')].map(x=>x.textContent).join('\n');
   for(const m of css.matchAll(/@font-face\{font-family:"Ikeda (Display|Italic|Stripe|Footer)";src:url\(data:font\/ttf;base64,([A-Za-z0-9+/=]+)\)/g))fonts[m[1]]=m[2];
   const source={schema:17,bundle:{seed:clone(seed),art:clone(artAssets),prompts:JSON.parse(document.querySelector("#prompt-seed").textContent),fonts,config:clone(localSettings)},state:packCampaigns(),settings:{'ikeda-prompts-v5':library,'ikeda-photo-quality-v1':photoQuality,'ikeda-visual-templates-v8':customTemplates}};
   const cache=new Map();
   async function resolve(x){
    if(typeof x==='string'&&localPhotoPath(x)){
     if(!cache.has(x)){let r=await fetch(x);if(!r.ok)throw Error('Foto local ausente: '+x);cache.set(x,await readLocalImage(await r.blob(),6000000))}
     return cache.get(x);
    }
    if(Array.isArray(x))return Promise.all(x.map(resolve));
    if(x&&typeof x==='object')return Object.fromEntries(await Promise.all(Object.entries(x).map(async([k,v])=>[k,await resolve(v)])));
    return x;
   }
   const result=await resolve(source);
   const url=URL.createObjectURL(new Blob([JSON.stringify(result)],{type:'application/json'}));
   let a=document.createElement('a');a.href=url;a.download='Ikeda_Migracao_v17.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
   toast('Acervo exportado. Importe este arquivo apenas no Estúdio autenticado.');
  }catch(e){toast('Exportação interrompida: '+e.message)}finally{button.disabled=false;button.textContent=original}
 }
})();
