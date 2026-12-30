'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],seed=JSON.parse($('#seed').textContent),artAssets=JSON.parse($('#art-assets').textContent);
// Campaign families: schedule is a suggestion; the imported workbook determines the real quantity.
const PROFILE_DATA={
 general:{name:'Loja geral',days:'Dias ainda não mapeados',startDay:null,qty:15,theme:'Ofertas da semana',prompt:'semanal',ref:'ref-geral',asset:'refGeneral',heroH:494,heroX:0,heroW:1080,gridX:34,right:34,price:'#122e71',base:'#0d1c3e',accent:'#c8a54d',style:'Cabeçalho sazonal ou temático, acabamento publicitário, cores da campanha e etiquetas comerciais arredondadas.'},
 feira:{name:'Feira / Verde',days:'Segunda e terça',startDay:1,qty:9,theme:'Segunda & Terça Verde',prompt:'perfil-feira',ref:'ref-feira',asset:'refFeira',heroH:364,heroX:0,heroW:1080,gridX:34,right:34,price:'#075039',base:'#084a2a',accent:'#79bf37',style:'Hortifruti fresco, folhas e vegetais realistas, verde profundo e amarelo, título volumétrico, fundo branco para as ofertas e etiquetas orgânicas verdes; frutas e verduras devem manter cores naturais.'},
 saudavel:{name:'Saudável',days:'Quarta e quinta',startDay:3,qty:9,theme:'Quarta e Quinta Saudável',prompt:'perfil-saudavel',ref:'ref-saudavel',asset:'refSaudavel',heroH:532,heroX:0,heroW:1080,gridX:32,right:32,price:'#214986',base:'#346330',accent:'#92c34f',style:'Verdes e amarelos naturais, frutas, sementes e elementos discretos de bem-estar, textura de madeira e título de alto impacto; área de ofertas branca, etiquetas azul-escuras. Não faça alegações de saúde não fornecidas.'},
 churrasco:{name:'Churrasco',days:'Sexta e sábado',startDay:5,qty:9,theme:'Ofertas do Churrasco',prompt:'perfil-churrasco',ref:'ref-churrasco',asset:'refChurrasco',heroH:230,heroX:260,heroW:820,gridX:270,right:18,price:'#142c48',base:'#27353b',accent:'#e1b15a',style:'Carvão, pedra, madeira, iluminação gastronômica e tipografia pesada de varejo. Reserve faixa decorativa vertical à esquerda e título no painel direito; a composição insere validade e ofertas. Não associe fotos de pratos a SKUs específicos.'}
};
const ALLOWED_COUNTS=[9,12,15];
const profileId=d=>PROFILE_DATA[d?.profile]?d.profile:'general';
const campaignProfile=d=>PROFILE_DATA[profileId(d)];
const profileTemplateId=t=>PROFILE_DATA[t?.profile]?t.profile:'general';
const validProductCount=n=>ALLOWED_COUNTS.includes(n);
const gridLabel=n=>validProductCount(n)?(n/3)+' colunas × 3 linhas':'Formato a definir';
function dateBRNow(){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());let get=k=>parts.find(p=>p.type===k)?.value;return [get('year'),get('month'),get('day')].join('-')}
function nextPeriod(id,today=dateBRNow()){
 const p=PROFILE_DATA[id];if(!p||p.startDay===null)return null;
 const start=new Date(today+'T12:00:00Z');if(Number.isNaN(start.getTime()))return null;
 start.setUTCDate(start.getUTCDate()+((p.startDay-start.getUTCDay()+7)%7));const end=new Date(start);end.setUTCDate(end.getUTCDate()+1);
 return {start:start.toISOString().slice(0,10),end:end.toISOString().slice(0,10)}
}
function profileOptions(selected='general'){return Object.entries(PROFILE_DATA).map(([id,p])=>'<option value="'+id+'" '+(id===selected?'selected':'')+'>'+safe(p.name)+' · '+safe(p.days)+'</option>').join('')}
function newProfile(){return PROFILE_DATA[$('#new-profile').value]?$('#new-profile').value:'general'}
function updateNewProfile(reselect=true){
 let id=newProfile(),p=PROFILE_DATA[id],source=newSource&&state[newSource];if(!source&&id!=='general'&&!$('#new-name').value.trim())$('#new-name').value=p.theme;let desired=source?source.doc.products.length:p.qty;
 $('#new-format').textContent=(source?'A cópia mantém ':'Formato sugerido: ')+desired+' produtos · '+gridLabel(desired);
 let next=nextPeriod(id);$('#new-suggestion').textContent=next?'Próxima janela completa: '+date(next.start)+' a '+date(next.end):'Periodicidade da loja geral a confirmar. Domingo não mapeado.';
 $('#new-use-dates').hidden=!next;$('#new-reference').hidden=false;$('#new-reference-img').src=artAssets[p.asset];$('#new-reference-caption').textContent=p.name+' · referência visual, não oferta atual';
 if(reselect)populateNewTemplates(id==='general'?'weekly-feirao':'sample-'+id);
}
function profileSummary(d){let p=campaignProfile(d);return p.name+' · '+p.days+' · '+d.products.length+' produtos · '+gridLabel(d.products.length)}
function openReference(id){let p=PROFILE_DATA[id]||PROFILE_DATA.general;$('#reference-title').textContent=p.name+' — referência';$('#reference-image').src=artAssets[p.asset];$('#reference-description').textContent=p.days+' · '+p.qty+' produtos na referência. Preços e datas desta arte não são importados.';$('#reference-dialog').showModal()}
function referencePanel(d){let p=campaignProfile(d);return '<div class="reference-panel"><button type="button" class="reference-thumb" data-reference="'+profileId(d)+'" title="Ampliar referência"><img src="'+safe(artAssets[p.asset])+'" alt="Arte de referência de '+safe(p.name)+'"></button><div><h3>'+safe(p.name)+'</h3><p>'+safe(p.days)+' · '+safe(gridLabel(d.products.length))+'</p><p class="muted">Referência para o padrão artístico, não para os preços.</p><button class="small" data-reference="'+profileId(d)+'">Ver referência completa</button></div></div>'}
function campaignCalendar(){return '<section class="week-families"><h3>Tipos de campanha</h3><div class="week-cards">'+Object.entries(PROFILE_DATA).filter(([id])=>id!=='general').concat([['general',PROFILE_DATA.general]]).map(([id,p])=>'<button type="button" class="week-card" data-new-profile="'+id+'"><img src="'+safe(artAssets[p.asset])+'" alt=""><span>'+safe(p.name)+'</span><small>'+safe(p.days)+' · '+p.qty+' produtos na referência</small></button>').join('')+'</div></section>'}

const EMPTY_PHOTO='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jVWsAAAAASUVORK5CYII=';
const ART_DEFAULT='Crie um visual publicitário sofisticado, com acabamento premium, iluminação realista, título de destaque e identidade visual coerente com a referência. Evite aparência genérica de IA, excesso de enfeites e tipografia ilegível.';
const PRODUCT_DEFAULT='Priorize o site do fabricante ou fornecedor. Verifique marca, variante, peso/unidade e código EAN quando informado.';
seed.art_prompt=seed.art_prompt??ART_DEFAULT;seed.source_file=seed.source_file??'Tablóide ANO NOVO(1).ods — base de teste';seed.source_heading=seed.source_heading??'';
seed.products.forEach(p=>{p.ai_prompt=p.ai_prompt??'';p.search_failed=p.search_failed??false});
const demo=true;
const VISION_PROMPTS=[
 {id:'vision-hortifruti-v1',kind:'vision',name:'Seleção de Hortifruti v1',text:'Priorize fotos comerciais de frutas, verduras e legumes frescos, com cor e variedade exatas; apenas o produto ofertado, inteiro ou com um corte que mostre sua qualidade, sobre fundo limpo. Rejeite lavoura, misturas e produtos murchos.'},
 {id:'vision-carnes-v1',kind:'vision',name:'Seleção de Açougue v1',text:'Priorize o corte correto, textura e cor naturais, produto fresco e apresentação apetitosa. Não aceite cortes diferentes, carne cozida quando a oferta é crua, acompanhamentos que pareçam inclusos ou montagem que induza a erro.'},
 {id:'vision-industrializados-v1',kind:'vision',name:'Seleção de Industrializados v1',text:'Priorize packshot original de fabricante ou catálogo confiável, embalagem frontal completa, marca, sabor, peso e variante legíveis. Evite reflexos fortes, embalagens deformadas, mockups e multipacks não ofertados.'}
];
const promptSeed=[...JSON.parse($('#prompt-seed').textContent),...VISION_PROMPTS].map(p=>({...p,revision:1}));
let library=JSON.parse(JSON.stringify(promptSeed)),promptEdit=null,promptKindFilter='all';
try{const cached=localStorage.getItem('ikeda-prompts-v5');if(demo&&cached){const parsed=JSON.parse(cached);if(Array.isArray(parsed)&&parsed.length)library=[...parsed,...promptSeed.filter(p=>!parsed.some(x=>x.id===p.id))]}}catch(e){}
const QUALITY_WEIGHTS={commercial:30,background:25,sharpness:20,framing:15,lighting:10};
const QUALITY_LABELS={commercial:'Apelo comercial',background:'Fundo limpo / transparência',sharpness:'Nitidez e legibilidade',framing:'Enquadramento',lighting:'Iluminação e cores'};
const DEFAULT_QUALITY={minimum:85,weights:{...QUALITY_WEIGHTS},model:'auto',removeBackground:true};
const QUALITY_KEY='ikeda-photo-quality-v1';
function validQuality(q){return !!q&&Number.isInteger(q.minimum)&&q.minimum>=0&&q.minimum<=100&&q.weights&&Object.keys(QUALITY_WEIGHTS).every(k=>Number.isInteger(q.weights[k])&&q.weights[k]>=0&&q.weights[k]<=100)&&Object.keys(q.weights).length===5&&Object.values(q.weights).reduce((a,b)=>a+b,0)===100&&typeof q.removeBackground==='boolean'&&(q.model==='auto'||library.some(p=>p.id===q.model&&p.kind==='vision'))}
let photoQuality={...DEFAULT_QUALITY,weights:{...QUALITY_WEIGHTS}};
try{let q=JSON.parse(localStorage.getItem(QUALITY_KEY)||'null');if(validQuality(q))photoQuality=q}catch(e){}
function productVisionModel(p){
 if(photoQuality.model!=='auto')return photoQuality.model;
 let n=normalize(p.name);
 if(/\b(atum|sardinha|salsicha|presunto|mortadela|salame|conserva|suco|molho|farinha|congelad[oa]s?|sache|lata|pacote|pote|embalagem|iogurte|oleo)\b/.test(n)&&!/\b(carne|alcatra|pernil|coxa|frango|picanha|costela|maminha|bovina|suina)\b/.test(n))return 'vision-industrializados-v1';
 if(/\b(alcatra|pernil|coxa|sobrecoxa|frango|picanha|costela|maminha|coxao|ac[eé]m|carne|bovina|bovino|suina|suino|lombo|patinho|linguica)\b/.test(n)&&!/\d+\s*(g|ml|l)\b/.test(n))return 'vision-carnes-v1';
 if(/\b(uva|maca|coco|limao|melao|melancia|berinjela|beterraba|repolho|pimentao|banana|tomate|alface|couve|cenoura|batata|cebola|abacaxi|abacate|manga|morango|laranja|pera|mam[aã]o|abobrinha|pepino|brocolis|mandioca|alho)\b/.test(n)&&!/\d+\s*(g|ml|l)\b/.test(n))return 'vision-hortifruti-v1';
 return 'vision-industrializados-v1';
}
function qualityFor(p){
 let id=productVisionModel(p),m=library.find(x=>x.id===id&&x.kind==='vision')||VISION_PROMPTS.find(x=>x.id===id)||VISION_PROMPTS[2];
 return {minimum:photoQuality.minimum,weights:{...photoQuality.weights},instructions:m.text,prompt_name:m.name,prompt_id:m.id,revision:m.revision||1}
}
function openQualitySettings(){
 if(webSearchTask){toast('Aguarde a busca atual.');return}
 $('#quality-model').innerHTML='<option value="auto">Automático por produto</option>'+library.filter(p=>p.kind==='vision').map(p=>'<option value="'+safe(p.id)+'">'+safe(p.name)+'</option>').join('');
 $('#quality-model').value=photoQuality.model;$('#quality-minimum').value=photoQuality.minimum;
 $('#quality-weights').innerHTML=Object.entries(QUALITY_LABELS).map(([k,label])=>'<label class="quality-weight">'+safe(label)+'<input type="number" min="0" max="100" step="1" data-quality-weight="'+k+'" aria-label="'+safe(label)+'" value="'+photoQuality.weights[k]+'"><span>%</span></label>').join('');
 $('#quality-remove').checked=photoQuality.removeBackground;$('#quality-error').textContent='';
 $('#quality-dialog').showModal()
}
function saveQualitySettings(){
 if(webSearchTask)return;
 let q={minimum:Number($('#quality-minimum').value),weights:Object.fromEntries($$('[data-quality-weight]').map(e=>[e.dataset.qualityWeight,e.value.trim()===''?NaN:Number(e.value)])),model:$('#quality-model').value,removeBackground:$('#quality-remove').checked};
 if($('#quality-minimum').value.trim()===''||!validQuality(q)){$('#quality-error').textContent='Use números inteiros de 0 a 100. Os cinco pesos devem somar 100%.';return}
 try{localStorage.setItem(QUALITY_KEY,JSON.stringify(q))}catch(e){$('#quality-error').textContent='Não foi possível salvar o padrão no navegador.';return}
 photoQuality=q;$('#quality-dialog').close();if(tab==='products')render();else showVisionState();toast('Padrão de fotos salvo.')
}
const localSettings=JSON.parse($('#local-settings').textContent);
const stores={irapuru:'Loja 4 — Irapuru',segunda:'Segunda loja — a definir'};
const PAYMENT_REFERENCE='Visa · Mastercard · VR · Credicard · Sodexo · Ticket · American Express · Elo';
const PAYMENT_OPTIONS=[{name:'Visa',crop:[290,22,41,31]},{name:'Mastercard',crop:[331,22,41,31]},{name:'VR',crop:[372,20,40,34]},{name:'Credicard',crop:[412,21,44,33]},{name:'Sodexo',crop:[289,54,44,34]},{name:'Ticket',crop:[333,54,42,34]},{name:'American Express',crop:[375,53,39,37]},{name:'Elo',crop:[414,53,42,37]},{name:'VA',crop:null}];
const builtInTemplates=[
{id:'reference-ano-novo',name:'Ano Novo do Preço Baixo',image:artAssets.hero,store:'irapuru',profile:'general'},
{id:'weekly-feirao',name:'Feirão da Semana',image:artAssets.weekly||'',store:null,profile:'general'},
{id:'sample-feira',name:PROFILE_DATA.feira.theme,image:artAssets.refFeira,crop:[0,0,1119,377],store:'irapuru',profile:'feira',reference:true,palette:{base:'#084a2a',price:'#075039',accent:'#79bf37'}},
{id:'sample-saudavel',name:PROFILE_DATA.saudavel.theme,image:artAssets.refSaudavel,crop:[0,0,1108,545],store:'irapuru',profile:'saudavel',reference:true,palette:{base:'#346330',price:'#214986',accent:'#92c34f'}},
{id:'sample-churrasco',name:PROFILE_DATA.churrasco.theme,image:artAssets.refChurrasco,crop:[260,0,781,220],store:null,profile:'churrasco',reference:true,palette:{base:'#27353b',price:'#142c48',accent:'#e1b15a'}}
];
let customTemplates=[];try{let a=JSON.parse(localStorage.getItem('ikeda-visual-templates-v8')||'[]');if(Array.isArray(a))customTemplates=a.filter(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(x.image||''))}catch(e){}
function visualTemplates(){return [...builtInTemplates,...customTemplates]}
function getTemplate(id,storeId){return visualTemplates().find(t=>t.id===id&&(!t.store||t.store===storeId))||null}
function selectedPayments(m){if(!m)return [];if(Array.isArray(m.selected))return PAYMENT_OPTIONS.filter(o=>m.selected.includes(o.name)).map(o=>o.name);const old=String(m.text||'').split(/[·,;\n]+/).map(x=>x.trim().toLowerCase());return PAYMENT_OPTIONS.filter(o=>old.includes(o.name.toLowerCase())).map(o=>o.name)}
function ensureModules(m,storeId){m=m||defaultModules(storeId);m.payments=m.payments||defaultModules(storeId).payments;m.payments.selected=selectedPayments(m.payments);m.payments.text=m.payments.selected.join(' · ');return m}
function paymentLabel(m){return selectedPayments(m).join(' · ')||'Formas de pagamento a confirmar'}

const MODULES=[{key:'illustrative',title:'Imagens ilustrativas',description:'Aviso abaixo do rodapé'},{key:'payments',title:'Cartões, VR, VA e tickets',description:'Formas de pagamento'},{key:'store',title:'Ofertas válidas para a loja',description:'Endereço e telefone da unidade'},{key:'social',title:'Mídias sociais',description:'Perfis e WhatsApp da unidade'}];
function defaultModules(storeId){return {illustrative:{enabled:true,text:'Imagens ilustrativas'},payments:{enabled:true,text:storeId==='irapuru'?PAYMENT_REFERENCE:'',selected:storeId==='irapuru'?PAYMENT_OPTIONS.filter(o=>o.crop).map(o=>o.name):[]},store:{enabled:true,text:storeId==='irapuru'?(localSettings.store||'A confirmar'):'Segunda loja — endereço e telefone a confirmar'},social:{enabled:true,text:storeId==='irapuru'?(localSettings.social||'A confirmar'):'Instagram, Facebook e WhatsApp — a confirmar'}}}
seed.profile='general';seed.modules=defaultModules('irapuru');seed.art_ref='reference-ano-novo';

const labels={draft:'Em edição',pending:'Aguardando aprovação',approved:'Aprovada',released:'Liberada',published:'Divulgação registrada',correction:'Em correção'};
const actionNames={imported:'Campanha iniciada',save:'Alterações salvas',submit:'Enviada para aprovação',return:'Devolvida para correção',approve:'Promoção aprovada',confirm:'Promoção confirmada e liberada',release:'Tabloide liberado',published:'Divulgação registrada (teste)',report:'Erro informado · versão anterior bloqueada',resolve:'Providência registrada · ocorrência encerrada'};
const fieldNames={profile:'Tipo de campanha',product_count:'Quantidade de produtos',name:'Descrição',start:'Início',end:'Fim',theme:'Tema',art_prompt:'Instruções para arte por IA',source_file:'Arquivo importado',source_heading:'Validade na planilha',art_ok:'Arte conferida',quality_standard:'Padrão visual conferido',ai_prompt:'Instruções de busca por IA',search_failed:'Busca sem resultado',ean:'EAN',old:'Preço de',price:'Preço por',source:'Fonte da foto',origin:'Origem',review:'Produto conferido',rights:'Uso autorizado',image:'Foto',photo_stale:'Foto precisa de reconferência',previous_identity:'Identidade anterior da foto',search_status:'Resultado da busca',search_provider:'Fornecedor da foto',search_title:'Descrição na fonte',search_attempts:'Tentativas de busca',search_image_url:'Endereço da foto',search_license:'Uso indicado pela fonte',vision_status:'Seleção visual por IA',vision_score:'Nota visual',vision_reason:'Motivo da avaliação',vision_count:'Quantidade de fotos avaliadas',vision_model:'Modelo de visão',vision_audit:'Avaliações das candidatas',vision_policy:'Padrão visual utilizado',photo_original:'Arquivo original',photo_treated:'Arquivo tratado',photo_treatment:'Tratamento da foto'};
const clone=x=>JSON.parse(JSON.stringify(x));const safe=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const money=n=>Number.isInteger(n)?(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'—';
const cents=v=>{let x=v.trim().replace(/^R\$\s*/,'').replace(/\s/g,'');if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(x)&&!/^\d+\.\d{1,2}$/.test(x))return null;let n=Number(x.includes(',')?x.replaceAll('.','').replace(',','.'): /^\d{1,3}(?:\.\d{3})+$/.test(x)?x.replaceAll('.',''):x);return Number.isFinite(n)&&n>=0&&n<1000000?Math.round(n*100):null};
const date=v=>/^\d{4}-\d\d-\d\d$/.test(v||'')?v.split('-').reverse().join('/'):'—';
const timed=v=>new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'});
const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const eanOk=v=>!v||/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(v)&&(10-[...v.slice(0,-1)].reverse().reduce((a,x,i)=>a+Number(x)*(i%2===0?3:1),0)%10)%10===Number(v.at(-1));
const sourceOk=p=>p.origin==='Gerada por IA'||Boolean(p.source?.trim());
const itemOk=p=>p.vision_status!=='rejected'&&!p.photo_stale&&p.name.trim()&&eanOk(p.ean)&&Number.isInteger(p.price)&&p.price>0&&Number.isInteger(p.old)&&p.price<=p.old&&p.review&&p.rights&&p.image!==EMPTY_PHOTO&&sourceOk(p)&&['Foto oficial','Foto autorizada','Gerada por IA'].includes(p.origin);
const itemStatus=p=>itemOk(p)?(p.origin==='Gerada por IA'?'Pronto · imagem de IA':'Pronto'):!p.name.trim()?'Descrição pendente':!eanOk(p.ean)?'EAN inválido':!Number.isInteger(p.price)||!Number.isInteger(p.old)||p.price<=0||p.price>p.old?'Confira o preço':p.vision_status==='rejected'?'Foto a substituir':p.photo_stale?'Descrição alterada · reveja a foto':p.image===EMPTY_PHOTO||!sourceOk(p)||!['Foto oficial','Foto autorizada','Gerada por IA'].includes(p.origin)?'Confirme a foto':'Conferir produto';
let actor={id:'operador',name:'Operador de teste',role:'editor'},csrf='',store='irapuru',tab='campaigns',doc=clone(seed),dirty=false,filter='',onlyPending=false,query='',scope='all',busy=false,toastTimer,historyReturn=null,campaignFilter='',campaignStore='all',catalogQuery='',newSource=null,storageAvailable=true;
const STATE_KEY='ikeda-campaigns-v6';
function makeCampaign(id,storeId,d,reason){return {id,store:storeId,name:stores[storeId],version:1,state:'draft',seq:0,doc:clone(d),created:new Date().toISOString(),events:[{action:'imported',actor_name:actor.name,at:new Date().toISOString(),version:1,reason,detail:[]}],incidents:[],history:[]}}
let activeId='ano-novo-base',demoState={},catalogCache={};
demoState[activeId]=makeCampaign(activeId,'irapuru',seed,'Campanha de referência; não comprova divulgação.');
function packCampaigns(){const assetMap=new Map(),assets=[];const data=clone(demoState),cache=clone(catalogCache);
 function pack(p){if(!assetMap.has(p.image)){assetMap.set(p.image,assets.length);assets.push(p.image)}p.image=assetMap.get(p.image)}
 for(const o of Object.values(data)){for(const p of o.doc.products)pack(p);for(const h of o.history)delete h.image}
 for(const p of Object.values(cache))pack(p);
 return {activeId,campaigns:data,catalog:cache,assets}}

function persistCampaigns(){try{localStorage.setItem(STATE_KEY,JSON.stringify(packCampaigns()));storageAvailable=true;return true}catch(e){storageAvailable=false;return false}}
function restoreCampaigns(){try{let raw=localStorage.getItem(STATE_KEY);if(!raw)return;let x=JSON.parse(raw);if(!x.campaigns||!Array.isArray(x.assets)||!x.campaigns[x.activeId])return;for(const o of Object.values(x.campaigns)){if(!stores[o.store]||!Array.isArray(o.doc?.products)||!validProductCount(o.doc.products.length))throw Error('invalid');for(const p of o.doc.products){p.image=x.assets[p.image]||EMPTY_PHOTO}o.doc.profile=profileId(o.doc);o.doc.modules=ensureModules(o.doc.modules,o.store);o.doc.art_ref=o.doc.art_ref||'pending'}demoState=x.campaigns;activeId=x.activeId;catalogCache=x.catalog||{};for(const p of Object.values(catalogCache))p.image=x.assets[p.image]||EMPTY_PHOTO}catch(e){storageAvailable=false}}
restoreCampaigns();let state=demoState;store=demoState[activeId].store;doc=clone(demoState[activeId].doc);
let c=()=>state[activeId],editable=()=>['draft','correction'].includes(c().state),manager=()=>actor.role==='manager',count=()=>doc.products.filter(itemOk).length,valid=()=>validProductCount(doc.products.length)&&count()===doc.products.length&&doc.art_ok&&doc.quality_standard===QUALITY_STANDARD&&doc.name.trim()&&doc.theme.trim()&&doc.start&&doc.end&&doc.start<=doc.end;
function toast(s){$('#toast').textContent=s;$('#toast').classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.add('hidden'),5000)}
function load(payload){if(Array.isArray(payload.prompts))library=payload.prompts;actor=payload.actor;state=payload.stores;csrf=payload.csrf||'';store=c().store;doc=clone(c().doc);doc.profile=profileId(doc);doc.art_prompt=doc.art_prompt??ART_DEFAULT;doc.source_file=doc.source_file??'Planilha anterior';doc.source_heading=doc.source_heading??'';doc.modules=ensureModules(doc.modules,store);doc.art_ref=doc.art_ref||'pending';if(editable()&&doc.quality_standard!==QUALITY_STANDARD)doc.art_ok=false;doc.products.forEach(p=>{p.ai_prompt=p.ai_prompt??'';p.search_failed=p.search_failed??false});dirty=false;render()}
async function request(path,body){const r=await fetch(path,body?{method:'POST',headers:{'Content-Type':'application/json','X-CSRF':csrf},body:JSON.stringify(body)}:{});const x=await r.json();if(!r.ok)throw Error(x.error||'Não foi possível concluir.');return x}
function delta(a,b){let d=[];for(const k of ['name','start','end','profile','theme','art_prompt','art_ok','quality_standard','source_file','source_heading','art_ref'])if(a[k]!==b[k])d.push({field:k,before:a[k],after:b[k]});if(a.products.length!==b.products.length)d.push({field:'product_count',before:a.products.length,after:b.products.length});for(let i=0;i<Math.max(a.products.length,b.products.length);i++){let before=a.products[i]||{},after=b.products[i]||{};for(const k of ['name','ean','old','price','source','origin','review','rights','image','ai_prompt','search_failed','photo_stale','previous_identity','search_status','search_provider','search_title','search_attempts','search_image_url','search_license','vision_status','vision_score','vision_reason','vision_count','vision_model','vision_audit','vision_policy','photo_original','photo_treated','photo_treatment'])if(before[k]!==after[k])d.push({name:after.name||before.name||'Produto '+(i+1),field:k,before:k==='image'?'Imagem anterior':before[k],after:k==='image'?'Imagem substituída':after[k]})}for(const m of MODULES){for(const k of ['enabled','text'])if(a.modules?.[m.key]?.[k]!==b.modules?.[m.key]?.[k])d.push({field:m.title+' · '+(k==='enabled'?'Exibir':'Texto'),before:a.modules?.[m.key]?.[k],after:b.modules?.[m.key]?.[k]})}return d}
function demoAct(a){const o=demoState[activeId],t=new Date().toISOString();let detail=[];if(a.action==='save'){detail=delta(o.doc,a.doc);if(!detail.length&&o.store===store)return;o.version++;o.doc=clone(a.doc);o.store=store;o.name=stores[store]}else if(a.action==='submit')o.state='pending';else if(a.action==='return')o.state=o.incidents.some(i=>i.status==='open')?'correction':'draft';else if(a.action==='approve')o.state='approved';else if(a.action==='confirm'){
 if(!['draft','correction','pending'].includes(o.state)||!valid())throw Error('Confira os produtos, validade e arte.');
 if(o.incidents.some(i=>i.status==='open'&&o.version<=i.original_version))throw Error('Salve uma nova versão corrigida antes de confirmar.');
 o.state='released';o.events.unshift({action:'approve',version:o.version,actor_name:actor.name,at:t,reason:'Confirmação direta',detail:[]});a.action='release';
 }else if(a.action==='release')o.state='released';else if(a.action==='published'){o.state='published';o.history.push(...o.doc.products.map(p=>({...p,version:o.version,at:t,actor:actor.name,start:o.doc.start,end:o.doc.end,campaign:o.doc.name})))}else if(a.action==='report'){o.incidents.unshift({id:Date.now(),original_version:o.version,description:a.reason,reporter:actor.name,reported_at:t,distributed:+['released','published'].includes(o.state),status:'open'});o.state='correction';o.history.filter(p=>p.version===o.version).forEach(p=>p.status='Em correção')}else if(a.action==='resolve'){let i=o.incidents.find(x=>x.id===a.incident);i.status='resolved';i.resolution=a.reason;i.resolver=actor.name;i.resolved_at=t;o.history.filter(p=>p.version===i.original_version).forEach(p=>p.status='Corrigida')}o.seq++;o.events.unshift({action:a.action,version:o.version,actor_name:actor.name,at:t,reason:a.reason||'',detail})}
async function act(action,extra={}){
 if(busy)return false;busy=true;
 try{const a={store,seq:c().seq,action,...extra};
 if(demo){if(action==='save'){registerCatalog(c().doc);registerCatalog(a.doc)}if(action==='confirm')registerCatalog(doc);demoAct(a);persistCampaigns();load({actor,stores:demoState})}
 else load(await request('/api/action',a));
 toast((actionNames[action]||'Salvo')+(storageAvailable?'':' · armazenamento local indisponível; sessão mantida'));return true;
 }catch(e){toast(e.message);return false}finally{busy=false}
}
async function save(){if(!dirty)return true;return act('save',{doc})}
async function confirmPromotion(){
 if(!valid()){toast('Confira todos os '+doc.products.length+' produtos, a validade e a arte.');return}
 if(typeof Image!=='undefined'){try{let audit=(await composePoster(clone(doc),store)).qualityReport;if(audit.errors.length){toast('Corrija os ajustes visuais antes de confirmar.');nav('art');return}}catch(e){toast('Não foi possível verificar a arte.');return}}
 if(!confirm('Confirmar os '+doc.products.length+' preços e liberar esta promoção? Seu usuário ficará registrado como responsável.'))return;
 if(await save())await act('confirm')
}
function change(){dirty=true;$('#meta').textContent=date(doc.start)+' a '+date(doc.end)+' · Versão '+c().version;$('#banner').querySelector('#unsaved').textContent='Alterações não salvas';preview();const saveButton=$('#save');if(saveButton)saveButton.disabled=false}
function nav(t){
 if(t==='campaigns'&&dirty){save().then(ok=>{if(ok){tab='campaigns';render()}});return}
 if(tab==='history'&&t==='products'){returnToProducts();return}
 if(t!=='history')historyReturn=null;
 tab=t;render()
}
function openProductHistory(p,el){
 historyReturn={campaignId:activeId,store,product:p.id,filter,onlyPending,scrollY:window.scrollY||0,top:el?.getBoundingClientRect().top??0};
 query=p.ean||p.name;scope=store;tab='history';render();window.scrollTo({top:0,behavior:'instant'});
}
function returnToProducts(){
 const prev=historyReturn;historyReturn=null;tab='products';
 if(prev&&prev.campaignId===activeId){filter=prev.filter;onlyPending=prev.onlyPending}
 render();
 if(prev&&prev.campaignId===activeId)requestAnimationFrame(()=>{
  const item=$('.product[data-id="'+prev.product+'"]');
  if(item){item.querySelector('[data-history]')?.focus({preventScroll:true});window.scrollTo({top:Math.max(0,(window.scrollY||0)+item.getBoundingClientRect().top-prev.top),behavior:'instant'})}
  else window.scrollTo({top:prev.scrollY,behavior:'instant'});
 });
}
function searchBox(id,value,placeholder){
 return '<div class="search-wrap"><input id="'+id+'" aria-label="'+safe(placeholder)+'" placeholder="'+safe(placeholder)+'" value="'+safe(value)+'"><button type="button" id="'+id+'-clear" class="clear-search'+(value?'':' hidden')+'" aria-label="Limpar pesquisa" title="Limpar pesquisa">×</button></div>'
}
function bindSearch(id,onChange){
 const input=$('#'+id),clear=$('#'+id+'-clear');
 const update=()=>{clear.classList.toggle('hidden',!input.value);onChange(input.value)};
 input.oninput=update;clear.onclick=()=>{input.value='';update();input.focus()};
 input.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();clear.click()}}
}
function badge(s,kind=''){return '<span class="badge '+kind+'">'+safe(s)+'</span>'}
function render(){
 if(!c())return;
 $('#title').textContent=({campaigns:'Campanhas',catalog:'Catálogo de produtos',library:'Biblioteca de prompts',history:'Histórico de ofertas'})[tab]||doc.name||'Nova promoção';$('#meta').textContent=tab==='campaigns'?'Crie e consulte seus tabloides':tab==='catalog'||tab==='library'?'Compartilhado entre as lojas':date(doc.start)+' a '+date(doc.end)+' · Versão '+c().version;$('#person').textContent=actor.name;$('#store-box').classList.toggle('hidden',['library','catalog','history'].includes(tab));$('#store-label').textContent=tab==='campaigns'?'Filtrar por loja':'Loja';$('#store').innerHTML=(tab==='campaigns'?'<option value="all">Todas as lojas</option>':'')+Object.entries(stores).map(([k,v])=>'<option value="'+k+'">'+safe(v)+'</option>').join('');$('#store').value=tab==='campaigns'?campaignStore:store;$('#store').disabled=tab!=='campaigns'&&!editable();
 $('#banner').classList.toggle('hidden',['campaigns','library','catalog'].includes(tab));$('#banner').innerHTML='<div class="tools">'+badge(labels[c().state],['approved','released','published'].includes(c().state)?'good':c().state==='correction'?'bad':'warn')+'<span class="muted" id="unsaved">'+(dirty?'Alterações não salvas':'Versão '+c().version)+'</span></div><p>'+ (storageAvailable?'Mockup · dados somente neste navegador':'Mockup · armazenamento indisponível; dados apenas nesta sessão')+'</p>';
 $$('.nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));$('#shell').classList.toggle('wide',['products','history','library','campaigns','catalog'].includes(tab));$('#preview').classList.toggle('hidden',['products','history','library','campaigns','catalog'].includes(tab));$('#workspace').classList.toggle('workspace-products',tab==='products');
 const info={campaigns:['Seus tabloides','Abra, duplique ou crie uma campanha.'],catalog:['Produtos cadastrados','Reutilize produtos e fotos já disponíveis.'],campaign:['Campanha','Loja e período da promoção'],products:['Produtos','Confira e edite os produtos nesta tela.'],art:['Arte do tabloide','Tema e referência visual'],review:['Conferência final','Confira os valores e confirme a promoção.'],history:['Histórico de promoções','Pesquise por produto ou EAN e selecione a loja.'],library:['Modelos reutilizáveis','Crie uma vez. Reutilize em qualquer campanha ou loja.']}[tab];$('#heading').textContent=info[0];$('#sub').textContent=info[1];
 $('#view').innerHTML=({campaigns:campaignsView,catalog:catalogView,campaign:campaignView,products:productsView,art:artView,review:reviewView,history:historyView,library:libraryView}[tab])();
 const next={campaign:'products',products:'art',art:'review'}[tab];
 $('#foot').innerHTML=['history','library','campaigns','catalog'].includes(tab)?'':('<div class="tools">'+(editable()?'<button id="save" class="small" '+(!dirty?'disabled':'')+'>Salvar alterações</button>':'<span class="muted">Versão protegida contra alterações.</span>')+'</div>'+(next?'<button id="next" class="primary">Continuar ›</button>':''));
 if($('#save'))$('#save').onclick=save;if($('#next'))$('#next').onclick=async()=>{if(await save())nav(next)};
 bind();showVisionState();preview()
}
function blankProduct(i){return {id:i,name:'',ean:'',old:null,price:null,source:'',origin:'Origem incerta',review:false,rights:false,image:EMPTY_PHOTO,ai_prompt:'',search_failed:false}}
function newDraft(name,storeId,start='',end='',id='general'){let p=PROFILE_DATA[id]||PROFILE_DATA.general;return {name,start,end,profile:id,theme:p.theme,art_ok:false,art_ref:'pending',art_prompt:models('art').find(x=>x.id===p.prompt)?.text||ART_DEFAULT,source_file:'',source_heading:'',modules:defaultModules(storeId),products:Array.from({length:p.qty},(_,i)=>blankProduct(i+1))}}
function canonicalName(p){return normalize(p.name).trim().replace(/\s+/g,' ')}
function knownCatalogKey(p){return p.ean&&eanOk(p.ean)?'ean:'+p.ean:'name:'+canonicalName(p)}
function matchCatalog(p,prior){prior=prior.filter(x=>!x.photo_stale&&x.vision_status!=='rejected');let exact=p.ean&&eanOk(p.ean)?prior.filter(x=>x.ean===p.ean&&canonicalName(x)===canonicalName(p)):[];if(exact.length===1)return exact[0];if(exact.length>1)return null;let desc=prior.filter(x=>canonicalName(x)===canonicalName(p)&&(!p.ean||!x.ean||p.ean===x.ean));return desc.length===1?desc[0]:null}
function registerCatalog(d){for(const p of d.products){if(!p.name.trim()||p.photo_stale||p.vision_status==='rejected')continue;let k=knownCatalogKey(p),prev=catalogCache[k],score=x=>(x.image&&x.image!==EMPTY_PHOTO?6:0)+(x.rights?3:0)+(x.review?1:0);if(!prev||score(p)>=score(prev))catalogCache[k]={...clone(p),from:d.name}}}
function catalogProducts(){
 let map=new Map(),campaigns=Object.values(state).sort((a,b)=>(a.created||'').localeCompare(b.created||''));
 function add(p,from){if(!p.name?.trim()||p.photo_stale||p.vision_status==='rejected')return;let k=knownCatalogKey(p),prev=map.get(k),score=x=>((x.image&&x.image!==EMPTY_PHOTO)?6:0)+(x.rights?3:0)+(x.review?1:0);if(!prev||score(p)>=score(prev))map.set(k,{...p,from})}
 for(let p of Object.values(catalogCache))add(p,p.from);for(let o of campaigns)for(let p of o.doc.products)add(p,o.doc.name);
 for(let p of doc.products)add(p,doc.name);
 return [...map.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'))
}
function campaignsView(){return campaignCalendar()+'<div class="list-tools">'+searchBox('campaign-filter',campaignFilter,'Buscar campanha')+'<span class="muted">'+Object.keys(state).length+' campanha(s)</span></div><div id="campaign-results">'+campaignRows()+'</div>'}
function campaignRows(){
 let records=Object.values(state).filter(o=>(campaignStore==='all'||o.store===campaignStore)&&normalize(o.doc.name+' '+o.name).includes(normalize(campaignFilter))).sort((a,b)=>(b.created||'').localeCompare(a.created||''));
 if(!records.length)return '<p class="notice">Nenhuma campanha encontrada.</p>';
 return '<div class="campaign-list">'+records.map(o=>{let hero=getTemplate(o.doc.art_ref,o.store)?.image;let qty=o.doc.products.filter(p=>p.name.trim()).length;return '<div class="campaign-row">'+(hero?'<img class="campaign-thumb" src="'+safe(hero)+'" alt="">':'<div class="campaign-thumb">'+safe(o.doc.theme||'Novo tabloide')+'</div>')+'<div><h3>'+safe(o.doc.name)+'</h3><p>'+safe(o.name)+' · '+safe(campaignProfile(o.doc).name)+' · '+qty+'/'+o.doc.products.length+' produtos</p></div><div><p>'+safe(date(o.doc.start))+' a '+safe(date(o.doc.end))+'</p><span class="muted">Versão '+o.version+'</span></div><div>'+badge(labels[o.state],['released','published','approved'].includes(o.state)?'good':o.state==='correction'?'bad':'warn')+'</div><div class="tools"><button class="small primary" data-open-campaign="'+safe(o.id)+'">Abrir</button><button class="small" data-duplicate-campaign="'+safe(o.id)+'">Duplicar</button></div></div>'}).join('')+'</div>'
}
function bindCampaignRows(){$$('[data-open-campaign]').forEach(b=>b.onclick=()=>openCampaign(b.dataset.openCampaign));$$('[data-duplicate-campaign]').forEach(b=>b.onclick=()=>openCampaignDialog(b.dataset.duplicateCampaign))}
async function openCampaign(id){if(!state[id])return;if(dirty&&!await save())return;activeId=id;store=c().store;doc=clone(c().doc);dirty=false;filter='';onlyPending=false;historyReturn=null;tab='products';persistCampaigns();render();window.scrollTo({top:0,behavior:'instant'})}
function openCampaignDialog(sourceId,requestedProfile='general'){
 newSource=sourceId;let o=sourceId&&state[sourceId];$('#new-title').textContent=o?'Duplicar campanha':'Nova campanha';$('#new-name').value=o?o.doc.name+' — nova campanha':'';$('#new-store').value=o?o.store:(campaignStore==='all'?store:campaignStore);$('#new-start').value='';$('#new-end').value='';let id=o?profileId(o.doc):requestedProfile;$('#new-profile').innerHTML=profileOptions(id);$('#new-profile').value=id;$('#new-profile').disabled=!!o;updateNewProfile(false);populateNewTemplates(o?.doc.art_ref||(id==='general'?'weekly-feirao':'sample-'+id));$('#new-hint').textContent=o?'A cópia reutiliza produtos, fotos e instruções. Os preços anteriores precisarão de nova conferência.':'A próxima etapa será importar a planilha. As fotos e os prompts cadastrados ficam disponíveis.';$('#new-error').textContent='';$('#campaign-dialog').showModal()
}
async function createCampaign(){
 let name=$('#new-name').value.trim(),storeId=$('#new-store').value,start=$('#new-start').value,end=$('#new-end').value;
 if(!name||name.length>100||!stores[storeId]||start&&end&&end<start){$('#new-error').textContent='Informe o nome, a loja e uma validade coerente.';return}
 if(dirty&&!await save())return;
 let d,source=newSource&&state[newSource];if(source){d=clone(source.doc);d.name=name;d.start=start;d.end=end;d.source_file='Base copiada de '+source.doc.name+' — conferir os preços';d.source_heading='';d.art_ok=false;d.products.forEach(p=>{p.review=false;p.search_failed=false;p.ai_prompt=''});if(storeId!==source.store){let defaults=defaultModules(storeId);for(const m of MODULES){defaults[m.key].enabled=d.modules[m.key].enabled}d.modules=defaults;if(!getTemplate(d.art_ref,storeId))d.art_ref='pending'}}
 else d=newDraft(name,storeId,start,end,newProfile());let selected=getTemplate($('#new-template').value,storeId);if(selected&&profileTemplateId(selected)!==profileId(d))selected=null;if(selected){d.art_ref=selected.id;d.theme=selected.name;if(selected.generation?.promptText)d.art_prompt=selected.generation.promptText}else if(['pending','generate-ai'].includes($('#new-template').value)){d.art_ref='pending'}
 let id='camp-'+Date.now()+'-'+Math.random().toString(36).slice(2,8);demoState[id]=makeCampaign(id,storeId,d,source?'Duplicada de '+source.doc.name+'; valores a reconferir.':'Nova campanha');activeId=id;store=storeId;doc=clone(d);dirty=false;filter='';onlyPending=false;historyReturn=null;let generateAfter=$('#new-template').value==='generate-ai';tab=generateAfter?'art':source?'products':'campaign';let stored=persistCampaigns();$('#campaign-dialog').close();render();if(generateAfter)openGenerator();toast((source?'Nova campanha duplicada. Confira os preços.':'Campanha criada. Importe a planilha de ofertas.')+(stored?'':' Dados apenas nesta sessão.'))
}
function catalogView(){return '<div class="list-tools">'+searchBox('catalog-query',catalogQuery,'Buscar produto ou EAN')+'<span class="muted">Catálogo compartilhado entre as lojas</span></div><p class="muted" style="margin-top:8px">Na importação, fotos de produtos correspondentes são reutilizadas. Para inserir manualmente, deixe uma linha livre na campanha.</p><div id="catalog-results">'+catalogRows()+'</div>'}
function catalogRows(){
 let items=catalogProducts().filter(p=>normalize(p.name+' '+p.ean).includes(normalize(catalogQuery)));return items.length?'<div class="catalog-list">'+items.map(p=>'<div class="catalog-row">'+(p.image===EMPTY_PHOTO?'<div class="photo empty-photo">Sem foto</div>':'<img class="photo" src="'+safe(p.image)+'" alt="">')+'<div><h3>'+safe(p.name)+'</h3><p>'+safe(p.ean?'EAN '+p.ean:'EAN não informado')+'</p></div><div>'+badge(p.image!==EMPTY_PHOTO?(p.rights?'Foto conferida':'Foto candidata'):'Sem foto',p.rights?'good':'warn')+'</div><div><p>'+safe(p.from)+'</p><p>'+safe(p.origin)+'</p></div><div><button class="small" data-catalog-insert="'+safe(knownCatalogKey(p))+'" '+(!editable()?'disabled':'')+'>Usar produto</button></div></div>').join('')+'</div>':'<p class="notice">Nenhum produto encontrado.</p>'
}
function bindCatalogRows(){$$('[data-catalog-insert]').forEach(b=>b.onclick=()=>insertCatalogProduct(b.dataset.catalogInsert))}
function insertCatalogProduct(key){
 if(!editable())return;let p=catalogProducts().find(x=>knownCatalogKey(x)===key);if(!p)return;
 let idx=doc.products.findIndex(x=>!x.name.trim());if(idx<0){toast('Não há linha livre nesta campanha. Importe uma planilha ou limpe uma descrição.');return}
 doc.products[idx]={...blankProduct(idx+1),name:p.name,ean:p.ean,image:p.image,source:p.source,origin:p.origin,rights:p.rights,...photoMeta(p)};dirty=true;tab='products';filter='';onlyPending=false;render();toast('Produto reutilizado. Informe os preços da nova campanha.')
}
function paymentPanel(m){
 let names=selectedPayments(m),disabled=!editable()||!m.enabled;
 return '<div id="mod-text-payments" class="payment-options">'+PAYMENT_OPTIONS.map(o=>'<label class="payment-choice"><input type="checkbox" data-payment="'+safe(o.name)+'" '+(names.includes(o.name)?'checked':'')+' '+(disabled?'disabled':'')+'>'+safe(o.name)+'</label>').join('')+'</div>'
}
function modulePanel(){return '<div class="module-panel"><h3>Elementos do tabloide</h3><p class="muted">Selecione os elementos que aparecem no rodapé.</p>'+MODULES.map(m=>{let x=doc.modules[m.key],disabled=!editable()?'disabled':'';let input=m.key==='payments'?paymentPanel(x):m.key==='illustrative'?'<input id="mod-text-'+m.key+'" data-module-text="'+m.key+'" value="'+safe(x.text)+'" '+(!editable()||!x.enabled?'disabled':'')+'>':'<textarea id="mod-text-'+m.key+'" data-module-text="'+m.key+'" rows="'+(m.key==='social'?3:2)+'" '+(!editable()||!x.enabled?'disabled':'')+'>'+safe(x.text)+'</textarea>';return '<div class="module-row"><label class="module-check"><input type="checkbox" data-module-enabled="'+m.key+'" '+(x.enabled?'checked':'')+' '+disabled+'> '+safe(m.title)+'</label>'+input+'</div>'}).join('')+'</div>'}
function modularFooter(){
 let m=doc.modules,ref='background-image:url('+artAssets.footer+')',logo='<div class="mod-logo" style="'+ref+'" role="img" aria-label="Supermercados Ikeda"></div>';
 let cards=m.payments.enabled?'<div class="mod-block mod-cards-select"><strong>Formas de pagamento</strong>'+safe(paymentLabel(m.payments))+'</div>':'';
 let location=m.store.enabled?'<div class="mod-block store"><strong>OFERTAS VÁLIDAS PARA A LOJA:</strong>'+safe(m.store.text)+'</div>':'';
 let social=m.social.enabled?'<div class="mod-block social"><strong>Redes sociais</strong>'+safe(m.social.text)+'</div>':'';
 let note=m.illustrative.enabled?'<div class="mod-note">'+safe(m.illustrative.text)+'</div>':'';
 return '<div class="mod-footer'+(!note?' no-note':'')+'"><div class="mod-main">'+logo+cards+location+social+'</div>'+note+'</div>'
}

function hasCurrentPhoto(p){return p.image!==EMPTY_PHOTO&&!p.photo_stale&&p.vision_status!=='rejected'}
function posterHtml(){let selected=getTemplate(doc.art_ref,store);let hero=selected?.image&&!selected.crop?'<img src="'+safe(selected.image)+'" alt="Arte de referência">':'<div class="theme-placeholder"><strong>'+safe(doc.theme||'Tema da campanha')+'</strong><small>Arte temática a gerar · '+safe(stores[store])+'</small></div>';return '<div class="poster">'+hero+'<div class="valid">'+safe(date(doc.start))+' A '+safe(date(doc.end))+' · OU ENQUANTO DURAREM OS ESTOQUES</div><div class="tiles" style="grid-template-columns:repeat('+(doc.products.length/3)+',minmax(0,1fr))">'+doc.products.map(p=>'<div class="tile"><div>'+safe(p.name||'Produto')+'</div>'+(!hasCurrentPhoto(p)?'<div class="no-photo">'+(p.photo_stale||p.vision_status==='rejected'?'Foto a rever':'Sem foto')+'</div>':'<div style="position:relative;height:100%;min-height:0"><img src="'+safe(p.image)+'" alt="">'+'</div>')+'<div class="price"><del>'+money(p.old)+'</del>'+money(p.price)+'</div></div>').join('')+'</div>'+modularFooter()+'<span class="watermark">PRÉVIA • NÃO PUBLICAR</span></div>'}
// A single canvas composition is used for both screen preview and PNG download.
const POSTER_W=1080,POSTER_H=1544;
const photoBitmapCache=new Map(),posterRenderIds=new WeakMap();
function posterBitmap(url){
 if(!url||url===EMPTY_PHOTO)return Promise.resolve(null);
 if(!photoBitmapCache.has(url)){if(photoBitmapCache.size>75)photoBitmapCache.clear();photoBitmapCache.set(url,new Promise(resolve=>{let i=new Image();i.onload=()=>resolve(i);i.onerror=()=>resolve(null);i.src=url}))}
 return photoBitmapCache.get(url)
}
function posterText(ctx,text,x,y,w,h,size,color,weight='600',align='center',maxLines=5){
 text=String(text||'');ctx.fillStyle=color;ctx.textBaseline='middle';ctx.textAlign=align;
 let lines=[],lineHeight;
 const split=(fontSize)=>{
  ctx.font=weight+' '+fontSize+'px "Ikeda Footer", Arial, sans-serif';let out=[];
  for(const paragraph of text.split('\n')){let line='';for(let word of paragraph.split(/\s+/).filter(Boolean)){if(ctx.measureText(word).width>w){let chunk='';for(const char of word){if(ctx.measureText(chunk+char).width>w&&chunk){if(line){out.push(line);line=''}out.push(chunk);chunk=char}else chunk+=char}word=chunk}let trial=line?line+' '+word:word;if(line&&ctx.measureText(trial).width>w){out.push(line);line=word}else line=trial}out.push(line)}
  return out
 };
 do{lines=split(size);lineHeight=size*1.13;if(lines.length<=maxLines&&lineHeight*lines.length<=h)break;size--}while(size>=8);
 const limit=Math.max(1,Math.min(maxLines,Math.floor(h/lineHeight)));if(lines.length>limit){lines=lines.slice(0,limit);let t=lines[limit-1];while(t.length&&ctx.measureText(t+'…').width>w)t=t.slice(0,-1);lines[limit-1]=t+'…'}
 const tx=align==='left'?x:x+w/2,ty=y+(h-lineHeight*lines.length)/2+lineHeight/2;lines.forEach((ln,i)=>ctx.fillText(ln,tx,ty+i*lineHeight,w))
}
function drawCover(ctx,img,x,y,w,h){let r=Math.max(w/img.naturalWidth,h/img.naturalHeight),sw=w/r,sh=h/r;ctx.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)/2,sw,sh,x,y,w,h)}
function drawPayments(ctx,footer,names,x,y,w,h){
 ctx.fillStyle='white';ctx.fillRect(x,y+2,w,h-4);posterText(ctx,'Aceitamos os cartões',x+3,y+3,w-6,17,14,'#1b2330','700','center',1);
 if(!names.length){posterText(ctx,'A confirmar',x+4,y+23,w-8,h-29,15,'#62758b','500');return}
 const cols=Math.min(4,names.length),rows=Math.ceil(names.length/cols),cw=(w-8)/cols,ch=(h-24)/rows;
 names.forEach((name,i)=>{let o=PAYMENT_OPTIONS.find(z=>z.name===name),px=x+4+(i%cols)*cw,py=y+20+Math.floor(i/cols)*ch;
 if(o?.crop&&footer){let [sx,sy,sw,sh]=o.crop,r=Math.min((cw-4)/sw,(ch-3)/sh),rw=sw*r,rh=sh*r;ctx.drawImage(footer,sx,sy,sw,sh,px+(cw-rw)/2,py+(ch-rh)/2,rw,rh)}else posterText(ctx,name,px+2,py,cw-4,ch,13,'#173b75','700','center',2)
 })
}
function drawContain(ctx,img,x,y,w,h){if(!img)return;let r=Math.min(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*r,ih=img.naturalHeight*r;ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih)}
// Shared, theme-independent print composition. A theme supplies only the hero and palette.
const QUALITY_STANDARD='Ikeda padrão visual 2.0';
const GEOMETRY=Object.freeze({heroH:494,dateH:38,footerY:1411,gridX:34,pad:3,gapX:3,gapY:6,nameH:53,priceH:66,columns:5,rows:3});
function geometryFor(d){
 let p=campaignProfile(d),n=validProductCount(d?.products?.length)?d.products.length:p.qty,cols=n/3;
 return {...GEOMETRY,heroH:p.heroH,heroX:p.heroX,heroW:p.heroW,gridX:p.gridX,right:p.right,columns:cols,rows:3,nameH:cols===3?44:53,priceH:cols===3?76:66,gapX:cols===3?9:3,gapY:6,profile:profileId(d)}
}
const FONTS={display:'"Ikeda Display", "Arial Narrow", sans-serif',italic:'"Ikeda Italic", "Arial Narrow", sans-serif',stripe:'"Ikeda Stripe", "Arial Narrow", sans-serif',regular:'"Ikeda Footer", Arial, sans-serif'};
let fontReady;
function readyPosterFonts(){
 if(!fontReady)fontReady=document.fonts?.load?Promise.all([document.fonts.load('27px "Ikeda Display"'),document.fonts.load('23px "Ikeda Italic"'),document.fonts.load('24px "Ikeda Stripe"'),document.fonts.load('18px "Ikeda Footer"')]):Promise.resolve();
 return fontReady
}
function visualText(ctx,s,x,y,size,font,color,align='left'){
 ctx.font=size+'px '+font;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillText(s,x,y)
}
function measure(ctx,s,size,font){ctx.font=size+'px '+font;return ctx.measureText(s).width}
function rounded(ctx,x,y,w,h,r,color){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fillStyle=color;ctx.fill()}
function hexColor(v){return typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:null}
function luminance(s){const rgb=[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]}
function contrast(a,b){let x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
function darkenUntil(color,foreground,min=4.5){while(contrast(color,foreground)<min){color='#'+[1,3,5].map(i=>Math.floor(parseInt(color.slice(i,i+2),16)*.88).toString(16).padStart(2,'0')).join('')}return color}
function posterPalette(t){let weekly=t?.id==='weekly-feirao',gold='#ffe13a';let base=hexColor(t?.palette?.base)||(weekly?'#6e100d':'#0d1c3e'),price=hexColor(t?.palette?.price)||(weekly?'#a01916':'#122e71');return {base:darkenUntil(base,'#ffffff'),price:darkenUntil(darkenUntil(price,'#ffffff'),gold),gold,accent:hexColor(t?.palette?.accent)||'#c8a54d',ink:'#132033'}}
// Empty padding only. The original source remains intact, including its proportions.
const trimCache=new WeakMap();
function photoBounds(img){
 if(trimCache.has(img))return trimCache.get(img);
 let iw=img.naturalWidth,ih=img.naturalHeight,full=[0,0,iw,ih],box=full;
 try{
  const scale=Math.min(1,512/Math.max(iw,ih)),w=Math.max(1,Math.round(iw*scale)),h=Math.max(1,Math.round(ih*scale));
  let work=document.createElement('canvas');work.width=w;work.height=h;let p=work.getContext('2d',{willReadFrequently:true});p.drawImage(img,0,0,w,h);let a=p.getImageData(0,0,w,h).data;
  // Trim only on transparent/near-white perimeter, not on colored backgrounds.
  let corners=[0,4*(w-1),4*(h-1)*w,4*(w*h-1)],alpha=corners.filter(i=>a[i+3]<20).length>=3;const neutral=alpha?null:neutralBackgroundMask(a,w,h);
  if(alpha||neutral?.mask){
   let xs=new Uint32Array(w),ys=new Uint32Array(h);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=4*(y*w+x);if(a[i+3]>20&&(alpha||!neutral.mask[y*w+x])){xs[x]++;ys[y]++}}
   let x0=xs.findIndex(v=>v>=Math.max(1,Math.ceil(h*.006))),y0=ys.findIndex(v=>v>=Math.max(1,Math.ceil(w*.006))),x1=w-1,y1=h-1;
   while(x1>x0&&xs[x1]<Math.max(1,Math.ceil(h*.006)))x1--;while(y1>y0&&ys[y1]<Math.max(1,Math.ceil(w*.006)))y1--;
   if(x0>=0&&y0>=0&&x1>x0&&y1>y0){
    x0=Math.max(0,x0-Math.ceil(w*.045));y0=Math.max(0,y0-Math.ceil(h*.045));x1=Math.min(w-1,x1+Math.ceil(w*.045));y1=Math.min(h-1,y1+Math.ceil(h*.045));
    let sx=Math.floor(x0*iw/w),sy=Math.floor(y0*ih/h),sw=Math.min(iw-sx,Math.ceil((x1+1)*iw/w)-sx),sh=Math.min(ih-sy,Math.ceil((y1+1)*ih/h)-sy);
    if(sw>=iw*.12&&sh>=ih*.12)box=[sx,sy,sw,sh];
   }
  }
 }catch(e){/* Use original image when inspection is unavailable. */}
 trimCache.set(img,box);return box
}
function nameLayout(ctx,name,w){
 let text=String(name||'Produto').trim().replace(/\s+/g,' ').replace(/(\d+(?:[.,]\d+)?)\s+(kg|g|ml|l|un|und)\b/gi,'$1\u00a0$2'),words=text.split(' ');
 for(let size=27;size>=22;size--){
  if(measure(ctx,text,size,FONTS.display)<=w)return {lines:[text],size,ok:true};
  let candidates=[];for(let j=1;j<words.length;j++){let a=words.slice(0,j).join(' '),b=words.slice(j).join(' '),aw=measure(ctx,a,size,FONTS.display),bw=measure(ctx,b,size,FONTS.display);if(Math.max(aw,bw)<=w)candidates.push({lines:[a,b],size,ok:true,score:Math.abs(aw-bw)})}
  if(candidates.length)return candidates.sort((a,b)=>a.score-b.score)[0]
 }
 return {lines:['Descrição longa','Revise no cadastro'],size:22,ok:false}
}
function heroReview(hero,g=geometryFor(doc),crop=null){
 if(!hero)return {ok:false,message:'Selecione um cabeçalho para a campanha.'};
 const W=crop?crop[2]:hero.naturalWidth,H=crop?crop[3]:hero.naturalHeight,target=g.heroW/g.heroH,ratio=W/H;
 if(crop&&(crop[0]<0||crop[1]<0||crop[0]+W>hero.naturalWidth||crop[1]+H>hero.naturalHeight))return {ok:false,message:'Referência incompatível.'};
 if(Math.abs(ratio/target-1)>.05)return {ok:false,message:'Cabeçalho fora da proporção '+target.toFixed(2).replace('.',',')+':1. Ajuste a arte sem cortar título ou marca.'};
 if(W<Math.floor(g.heroW*.85)||H<Math.floor(g.heroH*.85))return {ok:false,message:'Cabeçalho com resolução insuficiente.'};
 return {ok:true,message:'Formato do cabeçalho compatível'}
}
function compactText(ctx,text,x,y,w,h,initial,min,color,font=FONTS.regular,maxLines=4,align='center'){
 const words=String(text??'').split('\n');
 for(let size=initial;size>=min;size--){
  let lines=[];for(const para of words){let line='';for(const word of para.split(/ +/).filter(Boolean)){let next=line?line+' '+word:word;if(line&&measure(ctx,next,size,font)>w){lines.push(line);line=word}else line=next}if(line)lines.push(line)}
  if(lines.length<=maxLines&&lines.length*size*1.14<=h&&lines.every(l=>measure(ctx,l,size,font)<=w)){let baseline=y+(h-lines.length*size*1.14)/2+size;lines.forEach((l,i)=>visualText(ctx,l,align==='left'?x:x+w/2,baseline+i*size*1.14,size,font,color,align));return true}
 }
 // Explicit blocker rather than truncating or rendering illegibly.
 visualText(ctx,'Revise o texto',x+w/2,y+h/2,Math.min(15,min),FONTS.regular,'#9e3534','center');return false
}
function drawCrop(ctx,img,x,y,w,h,sx,sy,sw,sh){if(!img)return;let r=Math.min(w/sw,h/sh),rw=sw*r,rh=sh*r;ctx.drawImage(img,sx,sy,sw,sh,x+(w-rw)/2,y+(h-rh)/2,rw,rh)}
function drawPriceCard(ctx,p,x,y,w,h,palette,report,profile='general'){
 const shape=()=>rounded(ctx,x,y,w,h,profile==='feira'?28:12,palette.price);shape();
 if(profile==='feira'){ctx.strokeStyle='#82c84b';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x+30,y+4);ctx.quadraticCurveTo(x+w*.6,y-2,x+w-23,y+10);ctx.stroke()}
 const scale=Math.min(1.28,h/66),font=n=>Math.round(n*scale),pad=profile==='feira'?19:10;
 let old=Number.isInteger(p.old)?(p.old/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):'—',promo=Number.isInteger(p.price)?(p.price/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):'—';
 // Center each complete line, not each text fragment. Measure actual glyph widths.
 const prefix='De R$ ',por='por ',currency='R$ ';
 let oldSize=font(23),size=font(37),labelSize=font(23),currencySize=font(24);
 const oldWidth=()=>measure(ctx,prefix,oldSize,FONTS.italic)+measure(ctx,old,oldSize,FONTS.display);
 const saleWidth=()=>measure(ctx,por,labelSize,FONTS.italic)+measure(ctx,currency,currencySize,FONTS.display)+measure(ctx,promo,size,FONTS.display);
 while(oldSize>16&&oldWidth()>w-2*pad)oldSize--;
 while(size>Math.min(28,font(37))&&saleWidth()>w-2*pad)size--;
 while(labelSize>16&&currencySize>17&&saleWidth()>w-2*pad){labelSize--;currencySize--}
 if(oldWidth()>w-2*pad||saleWidth()>w-2*pad){
   report.errors.push((p.name||'Produto')+': preço não cabe na etiqueta.');shape();visualText(ctx,'Revise o preço',x+w/2,y+h*.58,19,FONTS.display,'#ffffff','center');return;
 }
 let oldStart=x+(w-oldWidth())/2,oldX=oldStart+measure(ctx,prefix,oldSize,FONTS.italic);
 visualText(ctx,prefix,oldStart,y+font(24),oldSize,FONTS.italic,'#ffffff');
 visualText(ctx,old,oldX,y+font(24),oldSize,FONTS.display,'#ffffff');
 let oldEnd=oldX+measure(ctx,old,oldSize,FONTS.display);ctx.strokeStyle='#ffffff';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(oldX,y+font(24)-oldSize*.35);ctx.lineTo(oldEnd,y+font(24)-oldSize*.35);ctx.stroke();
 let xx=x+(w-saleWidth())/2;
 visualText(ctx,por,xx,y+h-font(10),labelSize,FONTS.italic,'#ffffff');xx+=measure(ctx,por,labelSize,FONTS.italic);
 visualText(ctx,currency,xx,y+h-font(10),currencySize,FONTS.display,palette.gold);xx+=measure(ctx,currency,currencySize,FONTS.display);
 visualText(ctx,promo,xx,y+h-font(10),size,FONTS.display,palette.gold);
}
function drawFooter(ctx,d,footer,palette,report){
 const W=POSTER_W,H=POSTER_H,fy=GEOMETRY.footerY,m=ensureModules(d.modules),noteH=m.illustrative.enabled?28:0,panelsY=fy+5,panelH=H-fy-noteH-6;
 let blocks=[{kind:'logo',weight:250}];if(m.payments.enabled)blocks.push({kind:'payments',weight:184});if(m.store.enabled)blocks.push({kind:'store',weight:322});if(m.social.enabled)blocks.push({kind:'social',weight:234});
 const gap=10,total=blocks.reduce((a,b)=>a+b.weight,0),available=W-64-gap*(blocks.length-1);let x=32;
 for(let b of blocks){let w=available*b.weight/total;
  if(b.kind==='logo'){if(footer)drawCrop(ctx,footer,x,panelsY,w,panelH,45,0,240,95);else compactText(ctx,'Supermercados Ikeda',x,panelsY,w,panelH,22,16,'#ffffff',FONTS.display)}
  else{
   rounded(ctx,x,panelsY,w,panelH,9,'#ffffff');
   if(b.kind==='payments'){
    compactText(ctx,'Aceitamos os cartões',x+4,panelsY+1,w-8,20,17,13,palette.price,FONTS.display,1);
    let names=selectedPayments(m.payments);if(!names.length){compactText(ctx,'A confirmar',x+5,panelsY+24,w-10,panelH-28,16,12,palette.ink);report.warnings.push('Formas de pagamento a confirmar.')}
    else{let cols=Math.min(4,names.length),rows=Math.ceil(names.length/cols),cw=(w-8)/cols,ch=(panelH-24)/rows;names.forEach((n,i)=>{let o=PAYMENT_OPTIONS.find(z=>z.name===n),px=x+4+(i%cols)*cw,py=panelsY+21+Math.floor(i/cols)*ch;if(o?.crop&&footer)drawCrop(ctx,footer,px+2,py+1,cw-4,ch-2,...o.crop);else if(!compactText(ctx,n,px+2,py,cw-4,ch,14,11,palette.ink,FONTS.regular,2))report.errors.push('Nome de cartão muito longo.')})}
   }else if(b.kind==='store'){
    compactText(ctx,'OFERTAS VÁLIDAS PARA A LOJA:',x+4,panelsY+3,w-8,20,17,13,palette.ink,FONTS.regular,1);
    if(!String(m.store.text||'').trim())report.errors.push('Informe os dados da loja ou desative esse bloco.');else if(/a confirmar/i.test(m.store.text))report.warnings.push('Dados da loja a confirmar.');let t=String(m.store.text||'').replace(/\s*\|\s*Fone:/gi,' |\nFone:');if(!compactText(ctx,t,x+6,panelsY+23,w-12,panelH-26,18,14,palette.ink,FONTS.regular,5))report.errors.push('Endereço ou telefone longo demais no rodapé.');
   }else{
    if(!String(m.social.text||'').trim())report.errors.push('Informe os contatos ou desative esse bloco.');else if(/a confirmar/i.test(m.social.text))report.warnings.push('Contatos da loja a confirmar.');let lines=String(m.social.text||'').split('\n').filter(Boolean),icons={instagram:[803,5,29,24],facebook:[803,31,29,26],whatsapp:[803,58,29,29]};
    if(lines.length>4){if(!compactText(ctx,m.social.text,x+6,panelsY+4,w-12,panelH-8,17,13,palette.ink,FONTS.regular,5))report.errors.push('Texto de redes sociais longo demais.')}
    else{let lineH=(panelH-10)/Math.max(1,lines.length);lines.forEach((line,i)=>{let a=line.match(/^(instagram|facebook|whatsapp)\s*[:–-]?\s*/i),crop=a&&icons[a[1].toLowerCase()],yy=panelsY+5+i*lineH;if(crop&&footer){drawCrop(ctx,footer,x+8,yy,25,lineH,...crop);line=line.slice(a[0].length)}if(!compactText(ctx,line,x+(crop&&footer?38:6),yy,w-(crop&&footer?45:12),lineH,20,14,palette.ink,FONTS.regular,1,'left'))report.errors.push('Contato de rede social longo demais.')})}
   }
  }
  x+=w+gap
 }
 if(noteH){let note=String(m.illustrative.text||'');let nw=measure(ctx,note,20,FONTS.italic)+24;ctx.strokeStyle=palette.accent;ctx.lineWidth=2;if(nw<W-120){ctx.beginPath();ctx.moveTo(26,H-20);ctx.lineTo((W-nw)/2,H-20);ctx.moveTo((W+nw)/2,H-20);ctx.lineTo(W-26,H-20);ctx.stroke()}if(!compactText(ctx,note,32,H-noteH,W-64,noteH-2,20,16,'#ffffff',FONTS.italic,1))report.errors.push('Aviso ilustrativo longo demais.')}
}
async function composePoster(d,storeId,templateOverride=null){
 await readyPosterFonts();
 let canvas=document.createElement('canvas');canvas.width=POSTER_W;canvas.height=POSTER_H;canvas.className='poster-render';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Prévia do tabloide com '+d.products.length+' produtos');
 const ctx=canvas.getContext('2d'),W=POSTER_W,H=POSTER_H,g=geometryFor(d),profile=campaignProfile(d);
 let selected=templateOverride||getTemplate(d.art_ref,storeId),palette=posterPalette(selected||{palette:{base:profile.base,price:profile.price,accent:profile.accent}});
 const [hero,footer,...images]=await Promise.all([posterBitmap(selected?.image),posterBitmap(artAssets.footer),...d.products.map(p=>posterBitmap(hasCurrentPhoto(p)?p.image:null))]);
 let report={standard:QUALITY_STANDARD,errors:[],warnings:[],photos:[],header:heroReview(hero,g,selected?.crop),profile:profileId(d),columns:g.columns,layout:[],contrast:{price:contrast(palette.price,palette.gold),old:contrast(palette.price,'#ffffff')}};
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};rect(0,0,W,H,palette.base);
 if(g.profile==='churrasco'){
  // Decorative sample is cropped from the provided reference only; no offer, date or store data copied.
  const side=await posterBitmap(artAssets.refChurrasco);if(side)drawCrop(ctx,side,0,0,260,g.footerY,0,0,260,1350);
 }
 if(hero){if(selected?.crop&&report.header.ok)drawCrop(ctx,hero,g.heroX,0,g.heroW,g.heroH,...selected.crop);else if(!selected?.crop)drawContain(ctx,hero,g.heroX,0,g.heroW,g.heroH)}
 else{posterText(ctx,d.theme||'Tema da campanha',g.heroX+35,25,g.heroW-70,g.heroH-50,60,palette.gold,'700','center',4)}
 if(!report.header.ok)report.errors.push(report.header.message);
 rect(g.heroX,g.heroH,g.heroW,g.dateH,palette.gold);
 let dateParts=[['OFERTAS VÁLIDAS DE ',palette.ink],[date(d.start)+' A '+date(d.end),'#9a201a'],[' OU ENQUANTO DURAREM OS ESTOQUES',palette.ink]],size=24;while(size>16&&dateParts.reduce((a,p)=>a+measure(ctx,p[0],size,FONTS.stripe),0)>g.heroW-20)size--;
 let off=g.heroX+(g.heroW-dateParts.reduce((a,p)=>a+measure(ctx,p[0],size,FONTS.stripe),0))/2;for(const [v,col] of dateParts){visualText(ctx,v,off,g.heroH+29,size,FONTS.stripe,col);off+=measure(ctx,v,size,FONTS.stripe)}
 if(!d.start||!d.end||d.start>d.end)report.errors.push('Informe e confira a validade das ofertas.');
 let gridY=g.heroH+g.dateH,gridW=W-g.gridX-g.right,gridH=g.footerY-gridY,cw=(gridW-2*g.pad-(g.columns-1)*g.gapX)/g.columns,ch=(gridH-2*g.pad-2*g.gapY)/3;
 rounded(ctx,g.gridX,gridY,gridW,gridH,14,'#ffffff');
 if(!validProductCount(d.products.length))report.errors.push('Use 9, 12 ou 15 produtos.');
 d.products.forEach((p,i)=>{
  let x=g.gridX+g.pad+i%g.columns*(cw+g.gapX),y=gridY+g.pad+Math.floor(i/g.columns)*(ch+g.gapY),middle=x+cw/2,layout=nameLayout(ctx,p.name,cw-9);
  if(!p.name?.trim()||!layout.ok)report.errors.push('Produto '+(i+1)+': '+(!p.name?.trim()?'informe a descrição.':'descrição longa demais — '+p.name));
  let nameY=g.profile==='churrasco'?y+ch-g.priceH-g.nameH:y;let lineStep=g.columns===3?21:25;let labelSize=g.columns===3&&layout.lines.length===2?Math.min(layout.size,24):layout.size;layout.lines.forEach((line,j)=>visualText(ctx,line,middle,nameY+(layout.lines.length===1?(g.columns===3?29:36):(g.columns===3?20:25))+j*lineStep,labelSize,FONTS.display,palette.ink,'center'));
  let priceY=y+ch-g.priceH,labelBelow=g.profile==='churrasco',imageY=labelBelow?y+3:y+g.nameH,imageEnd=labelBelow?priceY-g.nameH-2:priceY-2,imageH=imageEnd-imageY,cardW=g.columns===3?Math.min(cw-16,270):cw-16,cardX=x+(cw-cardW)/2;
  if(images[i]){
   let [sx,sy,sw,sh]=photoBounds(images[i]),r=Math.min((cw-5)/sw,imageH/sh),rw=sw*r,rh=sh*r;
   ctx.drawImage(images[i],sx,sy,sw,sh,middle-rw/2,imageEnd-rh,rw,rh);
   let issues=[];if(sw<rw*1.15||sh<rh*1.15)issues.push('resolução limitada');if(rw*rh<(cw-5)*imageH*.28)issues.push('foto com pouca presença visual');
   if(issues.length)report.photos.push({name:p.name,issues});
   report.layout.push({id:p.id,name:p.name,lines:layout.lines,old:p.old,price:p.price,photo:[middle-rw/2,imageEnd-rh,rw,rh],source:[sx,sy,sw,sh],priceBox:[cardX,priceY,cardW,g.priceH]});
  }else{rounded(ctx,x+9,imageY+6,cw-18,imageH-10,8,'#f0f2f5');posterText(ctx,p.photo_stale||p.vision_status==='rejected'?'Foto a rever':'Sem foto',x+10,imageY+6,cw-20,imageH-10,16,'#62758b','500','center',2);report.errors.push('Produto '+(i+1)+': '+(p.photo_stale||p.vision_status==='rejected'?'foto precisa de reconferência.':'foto ausente.'))}
  if(!Number.isInteger(p.old)||!Number.isInteger(p.price)||p.price<=0||p.old<p.price)report.errors.push('Produto '+(i+1)+': confira os preços.');
  drawPriceCard(ctx,p,cardX,priceY,cardW,g.priceH,palette,report,g.profile);
 });
 drawFooter(ctx,d,footer,palette,report);
 rounded(ctx,13,13,250,30,5,'#203c5b');visualText(ctx,'PRÉVIA · NÃO PUBLICAR',138,34,20,FONTS.display,'#ffffff','center');
 canvas.qualityReport=report;return canvas
}

async function renderPosterInto(el){
 const id=(posterRenderIds.get(el)||0)+1;posterRenderIds.set(el,id);el.innerHTML=posterHtml();
 // Mocked DOM test environment has no canvas; retain HTML fallback.
 if(typeof Image==='undefined'||!document.createElement)return;
 if(tab==='art'&&el===$('#poster')){let q=$('#quality-status');if(q)q.setAttribute('aria-busy','true');let a=$('#art-ok');if(a)a.disabled=true}
 try{let canvas=await composePoster(clone(doc),store);if(posterRenderIds.get(el)===id){el.replaceChildren(canvas);if(tab==='art'&&el===$('#poster'))showQualityReport(canvas.qualityReport)}}catch(e){console.warn('Prévia em canvas indisponível',e);if(tab==='art'&&el===$('#poster'))showQualityReport({errors:['Não foi possível verificar a arte.'],warnings:[],photos:[]})}
}
let downloadBusy=false;
async function downloadPoster(){
 if(downloadBusy)return;downloadBusy=true;const buttons=['#download-side','#download-products','#download-modal'].map($).filter(Boolean);buttons.forEach(b=>b.disabled=true);
 try{const snapshot=clone(doc),canvas=await composePoster(snapshot,store);let blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Não foi possível criar o PNG.')),'image/png'));let url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Ikeda_'+normalize(snapshot.name||'tabloide').replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')+'_v'+c().version+'_PREVIA.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);toast('PNG de teste baixado. Você pode anexá-lo no WhatsApp.')}catch(e){toast('Não foi possível baixar a imagem. '+e.message)}finally{downloadBusy=false;buttons.forEach(b=>b.disabled=false)}
}

function preview(){if(!['history','library','products','campaigns','catalog'].includes(tab))renderPosterInto($('#poster'))}
function sourceStrip(){return '<div class="source-strip"><div class="source-text"><div class="muted">Planilha de ofertas</div><div class="source-file">'+safe(doc.source_file||'Nenhuma planilha selecionada')+'</div>'+(doc.source_heading?'<div class="muted">'+safe(doc.source_heading)+'</div>':'')+'</div>'+(editable()?'<button id="open-import" class="small">Importar planilha</button>':'')+'</div>'}
function campaignView(){let dis=editable()?'':'disabled';return sourceStrip()+'<p class="muted" style="margin-bottom:12px">'+safe(profileSummary(doc))+'</p><div class="tools" style="margin-bottom:14px"><span>Template: '+safe(getTemplate(doc.art_ref,store)?.name||'Ainda não selecionado')+'</span><button class="small" id="change-visual-template">Alterar template</button></div><div class="grid2"><div class="field full"><label>Nome da campanha</label><input data-doc="name" value="'+safe(doc.name)+'" '+dis+'></div><div class="field"><label>Início</label><input type="date" data-doc="start" value="'+safe(doc.start)+'" '+dis+'></div><div class="field"><label>Fim</label><input type="date" data-doc="end" value="'+safe(doc.end)+'" '+dis+'></div></div><p class="muted" style="margin-top:12px">Confirme as datas de validade da planilha antes de liberar a promoção.</p>'}
// Free catalog search: only missing photographs; candidate results always need confirmation.
const webSearchHosted=()=>typeof location!=='undefined'&&typeof location.protocol==='string'&&location.protocol==='http:'&&location.hostname==='127.0.0.1'&&location.port==='8765';
let webSearchTask=null;
const webMissing=p=>p.name.trim()&&(p.image===EMPTY_PHOTO||p.photo_stale);
const webKey=p=>canonicalName(p)+'|'+String(p.ean||'');
const webEligible=(p,manual=false)=>webMissing(p)||(manual&&p.name.trim()&&p.image!==EMPTY_PHOTO&&!p.review&&!p.rights&&p.origin==='Foto candidata');
const localTreatEligible=p=>p.name.trim()&&hasCurrentPhoto(p)&&!p.review&&!p.rights;
const webNeedsVision=p=>!webMissing(p)&&webEligible(p,true)&&(p.vision_status!=='selected'||p.vision_policy!==JSON.stringify(qualityFor(p)));
const VISION_KEYS=['vision_status','vision_score','vision_reason','vision_count','vision_model','vision_audit','vision_policy'];
const PHOTO_KEYS=['photo_original','photo_treated','photo_treatment'];
let visionState=null,visionBusy=false,visionRefreshSeq=0;
function visionLabel(){
 if(!webSearchHosted())return 'Abra pelo Iniciar.cmd para configurar a IA';
 if(!visionState)return 'Consultando configuração da IA…';
 return (visionState.message||'IA de visão')+(visionState.configured&&!visionState.storage_error?' · '+visionState.used+'/'+visionState.limit+' consultas/24h':'');
}
function showVisionState(){
 const status=$('#vision-state');if(status)status.textContent=visionLabel();
 const info=$('#vision-info');if(info){
  info.textContent=visionLabel();
  info.className='badge '+(visionState?.status_error||visionState?.storage_error||visionState?.connection==='rejected'||visionState?.connection==='unavailable'?'bad':visionState?.key_saved&&visionState?.connection==='verified'&&visionState?.ready?'good':'warn');
 }
 const storage=$('#vision-storage');if(storage){
  const when=visionState?.saved_at?new Date(visionState.saved_at*1000).toLocaleString('pt-BR'):'';
  const tested=visionState?.checked_at?new Date(visionState.checked_at*1000).toLocaleString('pt-BR'):'';
  storage.textContent=visionState?.status_error?'Não foi possível confirmar a gravação neste momento.':
   visionState?.key_saved?'Chave registrada neste computador'+(when?' em '+when:'')+'.'+(tested?' Último teste: '+tested+'.':''):
   visionState?.storage_error?'Revise a mensagem acima.':visionState?'Nenhuma chave registrada.':'Verificando arquivo local…';
 }
 const btn=$('#vision-configure');if(btn)btn.disabled=!!webSearchTask||!webSearchHosted()||visionBusy;
 const global=$('#vision-global');if(global){global.title=visionLabel();global.disabled=!!webSearchTask||visionBusy}
 const recheck=$('#vision-recheck');if(recheck)recheck.disabled=!editable()||!visionState?.ready||!!webSearchTask||!webSearchHosted()||!doc.products.some(webNeedsVision);
 const test=$('#vision-test');if(test)test.disabled=visionBusy||!!webSearchTask||!visionState?.key_saved||!!visionState?.status_error;
 const disable=$('#vision-disable');if(disable)disable.disabled=visionBusy||!!webSearchTask||!visionState?.key_saved;
 const save=$('#vision-save');if(save){save.disabled=visionBusy||!!webSearchTask;save.textContent=visionState?.key_saved?'Salvar nova chave':'Salvar chave'}
 const input=$('#vision-key');if(input){input.disabled=visionBusy;input.placeholder=visionState?.key_saved?'Chave salva — cole outra apenas para trocar':'Cole a chave do Google AI Studio'}
 const checkbox=$('#vision-free');if(checkbox)checkbox.disabled=visionBusy;
}
async function refreshVisionState(){
 if(!webSearchHosted()||visionBusy)return false;
 const seq=++visionRefreshSeq;
 try{
  const res=await fetch('/api/vision-status',{cache:'no-store'});
  if(!res.ok)throw Error('Estado da IA indisponível');
  const data=await res.json();
  if(typeof data.configured!=='boolean'||typeof data.key_saved!=='boolean')throw Error('Servidor antigo ou resposta inesperada');
  if(seq!==visionRefreshSeq||visionBusy)return false;
  visionState=data;
  if($('#vision-dialog')?.open&&!$('#vision-key').value)$('#vision-free').checked=!!data.key_saved;
  showVisionState();return true;
 }catch(e){
  if(seq===visionRefreshSeq&&!visionBusy){
   visionState={status_error:true,ready:false,message:'Não foi possível verificar a chave. Confirme que o servidor está atualizado e aberto.'};showVisionState();
  }
  return false;
 }
}
function openVisionConfig(){
 if(!webSearchHosted()){toast('Abra pelo Iniciar.cmd para configurar.');return}
 if(webSearchTask){toast('Aguarde a busca atual.');return}
 $('#vision-key').value='';$('#vision-free').checked=!!visionState?.key_saved;$('#vision-message').textContent='';
 showVisionState();$('#vision-dialog').showModal();void refreshVisionState();
}
function closeVisionConfig(){if(visionBusy)return;$('#vision-key').value='';$('#vision-dialog').close()}
async function visionAction(path,body,loading){
 if(visionBusy)return false;
 const msg=$('#vision-message');visionBusy=true;++visionRefreshSeq;msg.textContent=loading;showVisionState();
 try{
  const res=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','X-Ikeda-Search':'v12'},body:JSON.stringify(body)});
  const data=await res.json();
  if(!res.ok)throw Error(data.error||'Não foi possível concluir a operação.');
  if(typeof data.key_saved!=='boolean')throw Error('Servidor antigo. Feche o terminal e execute Atualizar.cmd.');
  visionState=data;return true;
 }catch(e){msg.textContent=e.message||'Não foi possível conectar ao servidor local.';return false}
 finally{visionBusy=false;showVisionState()}
}
async function saveVisionConfig(disable=false){
 const key=$('#vision-key').value.trim(),confirmed=$('#vision-free').checked,msg=$('#vision-message');
 if(!disable&&(!key||!confirmed)){msg.textContent='Cole a chave e marque a confirmação de projeto gratuito.';return}
 if(!await visionAction('/api/vision-config',disable?{disable:true}:{key,free_confirmed:confirmed},disable?'Removendo a chave…':'Gravando e verificando o arquivo local…'))return;
 if(disable){
  if(visionState.key_saved){msg.textContent='Não foi possível confirmar a remoção da chave.';return}
  $('#vision-key').value='';$('#vision-free').checked=false;msg.textContent='Chave removida deste computador.';
 }else{
  if(!visionState.key_saved){msg.textContent='Não foi possível confirmar a gravação. Confira a mensagem acima.';return}
  $('#vision-key').value='';$('#vision-free').checked=true;
  msg.textContent='Chave gravada com sucesso. Clique em Testar conexão para verificar o acesso ao Google.';
 }
 // Keep this dialog open, so saving has unmistakable feedback.
}
async function testVisionConnection(){
 if(!visionState?.key_saved||$('#vision-key').value){$('#vision-message').textContent='Salve a nova chave antes de testar.';return}
 if(!await visionAction('/api/vision-test',{},'Consultando o modelo no Google, sem gerar conteúdo…'))return;
 $('#vision-message').textContent=visionState.connection==='verified'?'Conexão verificada. Nenhuma consulta de análise de fotos foi consumida. O teste não confirma a franquia de geração.':(visionState.connection_message||'Não foi possível verificar o acesso.')+' A chave permanece salva.';
}
function applyVisionMeta(p,result){
 for(const k of VISION_KEYS)delete p[k];
 if(['selected','rejected','unavailable','off','not_run'].includes(result.vision_status)){
  p.vision_status=result.vision_status;
  p.vision_reason=String(result.vision_reason||'').slice(0,180);
  if(Number.isInteger(result.vision_score)&&result.vision_score>=0&&result.vision_score<=100)p.vision_score=result.vision_score;
  if(Number.isInteger(result.vision_count)&&result.vision_count>=0&&result.vision_count<=3)p.vision_count=result.vision_count;
  if(result.vision_model)p.vision_model=String(result.vision_model).slice(0,80);
  if(Array.isArray(result.vision_audit))p.vision_audit=JSON.stringify(result.vision_audit.slice(0,3)).slice(0,4000);
  if(result.vision_policy&&typeof result.vision_policy==='object')p.vision_policy=JSON.stringify(result.vision_policy).slice(0,8000);
 }
}
function webStatus(p){
  if(p.vision_status==='selected')return 'IA selecionou '+(p.vision_score??'')+'/100 · '+(p.vision_count||1)+' candidata(s)'+(p.photo_treatment==='removed-white'?' · Fundo removido':p.photo_treatment==='transparent'?' · Transparente':p.photo_treatment==='not-archived'?' · Acervo não salvo':'');
  if(p.vision_status==='rejected')return 'IA não recomendou as candidatas';
  if(p.vision_status==='unavailable')return 'Sem análise da IA · confira manualmente';
  if(p.search_status==='found')return (p.search_provider||'Web')+' · candidata'+(p.photo_treatment==='not-archived'?' · Acervo não salvo':'');
  if(p.search_status==='not_found')return 'Sem correspondência na busca';
  if(p.search_status==='unavailable')return 'Busca indisponível';
  if(p.search_status==='invalid')return 'Confira descrição ou EAN';
  return '';
}
function clearWebMeta(p){for(const k of ['search_status','search_provider','search_title','search_attempts','search_image_url','search_license',...VISION_KEYS])delete p[k]}
function clearPhotoMeta(p){for(const k of PHOTO_KEYS)delete p[k]}
function photoMeta(p){return Object.fromEntries(PHOTO_KEYS.filter(k=>p[k]!==undefined).map(k=>[k,p[k]]))}
function webSearchPanel(){
 const task=webSearchTask?.doc===doc?webSearchTask:null, missing=doc.products.filter(webMissing).length;
 let note=task?(task.mode==='treatment'?'Tratando ':'Buscando ')+task.done+'/'+task.total+' · '+task.found+' foto(s) candidata(s)':!webSearchHosted()?'Abra pelo Iniciar.cmd para ativar a busca gratuita.':missing?missing+' produto(s) sem foto atual.':'Todos os produtos têm foto. Confira ou reavalie as candidatas.';
 return '<div class="web-search-panel" role="status" aria-live="polite"><div><div class="web-search-title">Busca automática de fotos</div><span id="web-search-progress">'+safe(note)+'</span><div id="vision-state" class="web-vision-state">'+safe(visionLabel())+'</div><div class="muted">Nota mínima: '+photoQuality.minimum+'/100 · '+(photoQuality.removeBackground?'Fundo automático':'Manter fundo')+'</div></div><div class="tools"><button id="vision-configure" type="button" class="small" '+(!webSearchHosted()||webSearchTask?'disabled':'')+'>Configurar IA</button><button id="photo-quality" class="small" type="button">Padrão das fotos</button><button id="photo-treat-local" class="small" type="button">Tratar fotos sem IA</button><button id="vision-recheck" type="button" class="small" disabled>Reavaliar fotos com IA</button><button id="web-search-all" type="button" class="small primary" '+(!editable()||!missing||!!webSearchTask||!webSearchHosted()?'disabled':'')+'>Buscar fotos pendentes</button><button id="web-search-stop" type="button" class="small" '+(!task?'hidden':'')+'>Parar</button></div></div>';
}
function refreshWebSearchPanel(){
 const note=$('#web-search-progress'),button=$('#web-search-all'),stop=$('#web-search-stop');
 if(!note||!button||!stop){showVisionState();return;}
 const task=webSearchTask?.doc===doc?webSearchTask:null,missing=doc.products.filter(webMissing).length;
 let found=doc.products.filter(p=>p.search_status==='found').length,failed=doc.products.filter(p=>['not_found','unavailable','invalid','vision_rejected'].includes(p.search_status)).length;
 note.textContent=task?(task.mode==='treatment'?'Tratando ':'Buscando ')+task.done+'/'+task.total+' · '+task.found+' encontrada(s)'+(task.current?' · '+task.current:''):!webSearchHosted()?'Abra pelo Iniciar.cmd para ativar a busca gratuita.':(found?found+' encontrada(s) na web · ':'')+missing+' sem foto atual'+(failed?' · '+failed+' busca(s) sem resultado':'')+'.';
 button.disabled=!editable()||!missing||!!webSearchTask||!webSearchHosted();const treat=$('#photo-treat-local');if(treat)treat.disabled=!editable()||!!webSearchTask||!webSearchHosted()||!doc.products.some(localTreatEligible);stop.hidden=!task;showVisionState();
}
// Conservative edge-connected neutral-background mask. Never synthesize pixels or remove interior whites.
function neutralBackgroundMask(rgba,w,h){
 const n=w*h;if(w<24||h<24||rgba.length!==4*n)return null;
 let transparent=0;for(let i=3;i<rgba.length;i+=4)if(rgba[i]<24)transparent++;
 if(transparent/n>.015)return {kind:'transparent',mask:null};
 const pale=i=>{let p=i*4,a=rgba[p],b=rgba[p+1],c=rgba[p+2];return Math.min(a,b,c)>=245&&Math.max(a,b,c)-Math.min(a,b,c)<=9};
 const edge=[];for(let x=0;x<w;x++){edge.push(x,(h-1)*w+x)}for(let y=1;y<h-1;y++)edge.push(y*w,y*w+w-1);
 if(edge.filter(pale).length/edge.length<.985||![0,w-1,(h-1)*w,n-1].every(pale))return null;
 const seen=new Uint8Array(n),queue=new Int32Array(n);let head=0,tail=0;
 function push(i){if(!seen[i]&&pale(i)){seen[i]=1;queue[tail++]=i}}
 edge.forEach(push);
 while(head<tail){let i=queue[head++],x=i%w,y=Math.floor(i/w);if(x)push(i-1);if(x<w-1)push(i+1);if(y)push(i-w);if(y<h-1)push(i+w)}
 const removed=tail/n;if(removed<.08||removed>.84)return null;
 // Require a clearly differentiated foreground boundary. Do not guess at pale packaging edges.
 let boundary=0,defined=0,x0=w,y0=h,x1=-1,y1=-1;
 for(let i=0;i<n;i++)if(!seen[i]){
  const x=i%w,y=Math.floor(i/w),j=i*4;
  x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
  if((x>0&&seen[i-1])||(x<w-1&&seen[i+1])||(y>0&&seen[i-w])||(y<h-1&&seen[i+w])){
   boundary++;if(Math.min(rgba[j],rgba[j+1],rgba[j+2])<=225||Math.max(rgba[j],rgba[j+1],rgba[j+2])-Math.min(rgba[j],rgba[j+1],rgba[j+2])>=20)defined++;
  }
 }
 if(!boundary||defined/boundary<.72||x0<2||y0<2||x1>w-3||y1>h-3||x1-x0<w*.20||y1-y0<h*.20)return null;
 return {kind:'removed-white',mask:seen};
}
async function compactWebImage(data,remove=photoQuality.removeBackground){
 if(typeof data!=='string'||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(data)||data.length>6_900_000)throw Error('Foto inválida.');
 const image=await posterBitmap(data);
 if(!image||!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>25_000_000)throw Error('Foto inválida.');
 const scale=Math.min(1,680/Math.max(image.naturalWidth,image.naturalHeight));
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,canvas.width,canvas.height);
 let treatment=remove?'preserved':'disabled';
 if(remove){const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),mask=neutralBackgroundMask(pixels.data,canvas.width,canvas.height);if(mask){treatment=mask.kind;if(mask.mask){for(let i=0;i<mask.mask.length;i++)if(mask.mask[i])pixels.data[i*4+3]=0;ctx.putImageData(pixels,0,0)}}}
 // Keep original proportions. Normalized alpha-aware bounds are used by the shared poster renderer.
 return {image:canvas.toDataURL('image/png'),treatment};
}
function localPhotoPath(value){return typeof value==='string'&&/^\/api\/photo-asset\/[a-f0-9]{64}\.(png|jpg|webp)$/.test(value)}
async function archivePhoto(original,treated,treatment,signal){
 try{
  const res=await fetch('/api/photo-archive',{method:'POST',headers:{'Content-Type':'application/json','X-Ikeda-Search':'v12'},body:JSON.stringify({original,treated}),signal});
  if(!res.ok)throw Error('Acervo indisponível');const data=await res.json();
  if(!localPhotoPath(data.original)||!localPhotoPath(data.treated))throw Error('Acervo indisponível');
  return {image:data.treated,meta:{photo_original:data.original,photo_treated:data.treated,photo_treatment:treatment}}
 }catch(e){
  // Fail safely: retain the existing local browser workflow; never report a disk archive that failed.
  return {image:treated,meta:{photo_treatment:'not-archived'}}
 }
}
function webResultURL(value){try{let x=new URL(value);return x.protocol==='https:'&&!x.username&&!x.password?x.href:''}catch(e){return ''}}
function applyWebResult(p,result,image){
 clearWebMeta(p);p.search_attempts=Array.isArray(result.attempts)?result.attempts.map(x=>String(x.source)+': '+String(x.status)).slice(0,4).join(' · ').slice(0,400):'';
 p.search_status=result.status;applyVisionMeta(p,result);
 if(result.status==='found'&&image&&webResultURL(result.source)&&webResultURL(result.image_url)){
   p.image=image;p.source=webResultURL(result.source);p.origin='Foto candidata';p.rights=false;p.review=false;p.photo_stale=false;p.previous_identity='';p.search_failed=false;p.ai_prompt='';
   clearPhotoMeta(p);if(result.photo_assets)Object.assign(p,result.photo_assets);
   p.search_provider=String(result.provider||'Web').slice(0,100);p.search_title=String(result.title||'').slice(0,240);p.search_image_url=webResultURL(result.image_url);p.search_license=String(result.license||'Uso a confirmar').slice(0,240);
 }else{
   p.search_status=result.status==='vision_rejected'?'vision_rejected':result.status==='not_found'?'not_found':result.status==='invalid'?'invalid':'unavailable';p.search_failed=p.search_status!=='invalid';
 }
 doc.art_ok=false;change();
}
function refreshWebRow(p){
 if(tab!=='products')return;
 // Do not replace another product's inputs, nor the row currently being edited.
 const el=$('.product[data-id="'+p.id+'"]');
 if(el&&typeof el.outerHTML==='string'){
   if(el.contains?.(document.activeElement)){el.addEventListener('focusout',()=>setTimeout(()=>{if(tab==='products'&&doc.products.includes(p))refreshWebRow(p)},0),{once:true});}
   else {el.outerHTML=productHtml(p);let newRow=$('.product[data-id="'+p.id+'"]');if(newRow)bindProductRow(newRow)}
 }else if(!el)rows();
 refreshCounts();refreshWebSearchPanel();
}
async function lookupWebPhotos(products=doc.products.filter(webMissing),manual=false){
 if(!editable())return;if(webSearchTask){toast('Aguarde a busca atual.');return}
 if(!webSearchHosted()){toast('Abra o Estúdio pelo Iniciar.cmd para ativar a busca gratuita.');return}
 const targets=products.filter(p=>webEligible(p,manual)).map(p=>({p,key:webKey(p),image:p.image,source:p.source,hadCurrent:!webMissing(p),policy:qualityFor(p),removeBackground:photoQuality.removeBackground}));
 if(!targets.length){toast('Nenhuma foto pendente.');return}
 const task={doc,id:activeId,total:targets.length,done:0,found:0,stopped:false,current:'',controller:null};
 webSearchTask=task;refreshWebSearchPanel();
 const active=()=>!task.stopped&&activeId===task.id&&doc===task.doc&&editable();
 try{
  for(const target of targets){
   if(!active())break;
   const p=target.p;
   const same=()=>active()&&doc.products.includes(p)&&webKey(p)===target.key&&p.image===target.image&&p.source===target.source&&webEligible(p,manual);
   if(!same()){task.done++;continue}
   let result,image=null;
   task.current=p.name;refreshWebSearchPanel();
   const controller=new AbortController();task.controller=controller;
   let timer=setTimeout(()=>controller.abort(),90000);
   try{
    if(!eanOk(p.ean)||p.name.trim().length<2||p.name.trim().length>250)result={status:'invalid'};
    else{
      const response=await fetch('/api/search-photo',{method:'POST',headers:{'Content-Type':'application/json','X-Ikeda-Search':'v12'},body:JSON.stringify({name:p.name,ean:p.ean||'',quality:target.policy}),signal:controller.signal});
      if(!response.ok)throw Error('Busca indisponível');
      result=await response.json();
      if(result.status==='found'&&(!target.hadCurrent||result.vision_status==='selected')){
       const processed=await compactWebImage(result.image,target.removeBackground);
       const data=typeof processed==='string'?processed:processed.image;
       const treatment=typeof processed==='string'?'preserved':processed.treatment;
       const archived=await archivePhoto(result.image,data,treatment,controller.signal);
       image=archived.image;result.photo_assets=archived.meta;
      }
    }
   }catch(e){result={status:'unavailable',attempts:[{source:'Web',status:'conexão indisponível'}]}}
   finally{clearTimeout(timer);task.controller=null}
   if(same()){
    if(target.hadCurrent&&result.vision_status!=='selected'){
      // An explicit re-search must not replace the current candidate on error/rejection.
      applyVisionMeta(p,{...result,vision_status:result.vision_status==='rejected'||p.vision_status==='rejected'?'rejected':'unavailable',
        vision_reason:result.vision_reason||'Nenhuma alternativa selecionada pela IA. Foto anterior mantida para revisão.'});if(p.vision_status==='rejected'){p.review=false;p.rights=false;doc.art_ok=false;let cached=catalogCache[knownCatalogKey(p)];if(cached?.image===p.image&&!cached.rights&&!cached.review)delete catalogCache[knownCatalogKey(p)]}change();
    }else{applyWebResult(p,result,image);if(p.search_status==='found')task.found++}
    refreshWebRow(p)
   }
   task.done++;task.current='';refreshWebSearchPanel();
  }
 }finally{
  if(webSearchTask===task)webSearchTask=null;
  refreshWebSearchPanel();void refreshVisionState();
  if(active())toast('Busca concluída: '+task.found+' candidata(s). Confira as fotos e salve a campanha.');
 }
}
async function treatLocalPhotos(){
 if(!editable()||webSearchTask||!webSearchHosted())return;
 const targets=doc.products.filter(localTreatEligible).map(p=>({p,image:p.image,key:webKey(p)}));
 if(!targets.length){toast('Não há fotos pendentes para tratar.');return}
 const task={doc,id:activeId,mode:'treatment',total:targets.length,done:0,found:0,stopped:false,current:'',controller:null};
 const remove=photoQuality.removeBackground;
 webSearchTask=task;refreshWebSearchPanel();
 const active=()=>!task.stopped&&doc===task.doc&&activeId===task.id&&editable();
 try{
  for(const item of targets){
   if(!active())break;
   let p=item.p,controller=new AbortController();task.controller=controller;task.current=p.name;refreshWebSearchPanel();
   const same=()=>active()&&doc.products.includes(p)&&p.image===item.image&&webKey(p)===item.key&&localTreatEligible(p);
   try{
    if(!same())continue;
    let original=p.photo_original||p.image;
    if(localPhotoPath(original)){const res=await fetch(original,{signal:controller.signal});if(!res.ok)throw Error('Original indisponível');original=await readLocalImage(await res.blob())}
    if(!/^data:image\/(png|jpeg|webp);base64,/.test(original))throw Error('Original indisponível');
    const processed=await compactWebImage(original,remove);
    const archived=await archivePhoto(original,processed.image,processed.treatment,controller.signal);
    if(same()&&archived.meta.photo_original){Object.assign(p,archived.meta);p.image=archived.image;doc.art_ok=false;change();task.found++;refreshWebRow(p)}
   }catch(e){/* Keep the existing image and continue; no automatic substitutions on failure. */}
   finally{task.done++;task.controller=null;task.current='';refreshWebSearchPanel()}
  }
 }finally{if(webSearchTask===task)webSearchTask=null;refreshWebSearchPanel();if(active())toast('Tratamento local: '+task.found+'/'+task.total+' foto(s) arquivadas. Confira os contornos. Nenhum token utilizado.')}
}
function stopWebSearch(){if(webSearchTask){webSearchTask.stopped=true;webSearchTask.controller?.abort();refreshWebSearchPanel()}}

function productsView(){let failed=doc.products.filter(p=>p.search_failed).length;return sourceStrip()+webSearchPanel()+'<div class="tools" style="margin-bottom:12px"><label style="margin:0">Validade</label><input aria-label="Início da validade" style="max-width:160px" type="date" data-doc="start" value="'+safe(doc.start)+'" '+(editable()?'':'disabled')+'><span>até</span><input aria-label="Fim da validade" style="max-width:160px" type="date" data-doc="end" value="'+safe(doc.end)+'" '+(editable()?'':'disabled')+'></div><div class="product-topbar"><div class="stats"><div class="stat"><strong>'+doc.products.length+'</strong><span>Produtos</span></div><div class="stat"><strong id="checked">'+count()+'/'+doc.products.length+'</strong><span>Conferidos</span></div><div class="stat"><strong id="pending">'+(doc.products.length-count())+'</strong><span>Pendentes</span></div></div><div class="tools"><button id="open-preview" class="small">Ver prévia</button><button id="download-products" class="small primary">Baixar PNG para WhatsApp</button><button id="help-search" class="small" '+(!failed||!editable()?'disabled':'')+'>Busca por IA ('+failed+')</button></div></div><div class="tools">'+searchBox('filter',filter,'Buscar produto ou EAN')+'<select id="filter-status"><option value="all">Todos</option><option value="pending" '+(onlyPending?'selected':'')+'>Pendentes</option></select></div><p class="muted" style="margin-top:9px">Clique na foto para ampliar ou em Trocar para usar um link/arquivo. Alterar descrição ou EAN exige nova conferência.</p><div class="product-table-wrap"><table class="product-table"><colgroup><col style="width:7%"><col style="width:24%"><col style="width:9%"><col style="width:9%"><col style="width:23%"><col style="width:15%"><col style="width:13%"></colgroup><thead><tr><th>Foto</th><th>Produto / EAN</th><th>De (R$)</th><th>Por (R$)</th><th>Origem / fonte</th><th>Conferência</th><th>Ações</th></tr></thead><tbody id="rows"></tbody></table></div>'}
function productHtml(p){let d=editable()?'':'disabled',q=encodeURIComponent((p.ean?p.ean+' ':'')+p.name+' embalagem foto oficial'),v=(n)=>n===null?'':(n/100).toFixed(2).replace('.',','),originok=['Foto oficial','Foto autorizada','Gerada por IA'].includes(p.origin);
return '<tr class="product" data-id="'+p.id+'"><td class="photo-cell" data-label="Foto"><div class="photo-box">'+(p.image===EMPTY_PHOTO?'<div class="empty-photo">Sem foto</div>':'<button type="button" data-expand-photo class="photo-open" title="Ampliar foto" aria-label="Ampliar foto de '+safe(p.name)+'"><img class="photo" src="'+safe(p.image)+'" alt=""></button>')+(editable()?'<button type="button" class="tiny" data-photo>Trocar</button>':'')+'</div></td><td class="product-info" data-label="Produto / EAN"><div class="stack"><input class="product-name" aria-label="Descrição do produto" data-k="name" title="'+safe(p.name)+'" value="'+safe(p.name)+'" '+d+'><input aria-label="EAN" data-k="ean" placeholder="EAN opcional" value="'+safe(p.ean)+'" '+d+'></div></td><td data-label="De (R$)"><input class="price-input" aria-label="Preço de" data-k="old" inputmode="decimal" value="'+v(p.old)+'" '+d+'></td><td data-label="Por (R$)"><input class="price-input promo-price" aria-label="Preço por" data-k="price" inputmode="decimal" value="'+v(p.price)+'" '+d+'></td><td class="source-info" data-label="Origem / fonte"><div class="stack"><select data-k="origin" aria-label="Origem da foto" '+d+'>'+['Foto candidata','Foto oficial','Foto autorizada','Origem incerta','Gerada por IA'].map(o=>'<option '+(p.origin===o?'selected':'')+'>'+o+'</option>').join('')+'</select><input data-k="source" aria-label="Fonte da imagem" title="'+safe(p.source)+'" value="'+safe(p.source)+'" placeholder="'+(p.origin==='Gerada por IA'?'Ferramenta de IA (opcional)':'Site ou fornecedor')+'" '+d+'>'+(editable()?'<button type="button" class="link-action" data-load-source>Carregar link como foto</button>':'')+((p.search_status||p.vision_status)?'<small class="web-photo-status" title="'+safe([p.search_attempts,p.vision_reason].filter(Boolean).join(' · '))+'">'+safe(webStatus(p))+(p.vision_reason?' · '+safe(p.vision_reason):p.search_title?' · '+safe(p.search_title):'')+'</small>':'')+(p.search_license?'<small class="muted">'+safe(p.search_license)+'</small>':'')+'</div></td><td class="check-info" data-label="Conferência"><div class="stack"><label class="check-label"><input type="checkbox" data-k="review" '+(p.review&&p.rights?'checked':'')+' '+d+'> Conferido</label><span data-item-status>'+badge(itemStatus(p),itemOk(p)?'good':'warn')+'</span></div></td><td class="actions-info" data-label="Ações"><div class="actions-col"><a data-search class="search-link" href="https://www.google.com/search?tbm=isch&q='+q+'" target="_blank" rel="noopener noreferrer">Busca manual ↗</a>'+(editable()&&webEligible(p,true)?'<button type="button" class="tiny" data-web-search>'+(webMissing(p)?'Buscar agora':'Reavaliar com IA')+'</button>':'')+(editable()?'<button class="tiny" data-failed>'+ (p.search_failed?'Não encontrada ✓':'Não encontrei')+'</button>':'')+'<button class="tiny" data-history>Histórico</button></div></td></tr>'}
function photoConfirmationError(p){if(!p.name.trim())return 'Informe a descrição do produto.';if(!eanOk(p.ean))return 'Confira o EAN informado.';if(!Number.isInteger(p.price)||p.price<=0||!Number.isInteger(p.old)||p.price>p.old)return 'Confira os preços De e Por.';if(p.image===EMPTY_PHOTO)return 'Adicione a foto antes de confirmar.';if(p.vision_status==='rejected')return 'A busca não retornou uma alternativa adequada. Troque a foto ou reavalie com IA.';if(p.photo_stale)return 'A descrição ou EAN mudou. Abra a foto e confirme se ela corresponde ao produto atual, ou troque a imagem.';if(!sourceOk(p))return 'Informe o site ou fornecedor da foto.';if(p.origin==='Origem incerta')return 'A origem está incerta. Escolha uma foto candidata ou uma origem conhecida.';return ''}
function updateProduct(p,k,value){
 const identity=['name','ean'].includes(k),before=canonicalName(p)+'|'+String(p.ean||'').trim();
 let oldIdentity={name:p.name,ean:p.ean};
 let previous=p[k];p[k]=['old','price'].includes(k)?cents(value):value;
 if(p[k]===previous)return;
 p.review=false;doc.art_ok=false;
 if(identity){
   const changed=before!==canonicalName(p)+'|'+String(p.ean||'').trim();
   if(changed){
      clearWebMeta(p);p.search_failed=false;p.ai_prompt='';p.rights=false;
      if(p.image!==EMPTY_PHOTO){if(!p.photo_stale)p.previous_identity=oldIdentity.name+(oldIdentity.ean?' · EAN '+oldIdentity.ean:'');p.photo_stale=true;if(['Foto oficial','Foto autorizada'].includes(p.origin))p.origin='Foto candidata'}
   }
 }else if(['origin','source'].includes(k)){
   clearWebMeta(p);p.rights=false;
   if(k==='origin'&&((previous==='Gerada por IA')!==(p.origin==='Gerada por IA')))p.source='';
 }
}
function acceptReassociatedPhoto(p){if(!p.photo_stale||!p.name.trim()||!eanOk(p.ean)||p.image===EMPTY_PHOTO)return false;p.photo_stale=false;p.previous_identity='';p.review=false;p.rights=false;doc.art_ok=false;return true}
function conferProduct(p){const error=photoConfirmationError(p);if(error)return error;if(p.origin==='Foto candidata')p.origin='Foto autorizada';p.review=true;p.rights=true;p.search_failed=false;return ''}
function refreshCounts(){if(!$('#checked'))return;$('#checked').textContent=count()+'/'+doc.products.length;$('#pending').textContent=doc.products.length-count();let failed=doc.products.filter(p=>p.search_failed).length;$('#help-search').textContent='Busca por IA ('+failed+')';$('#help-search').disabled=!failed||!editable()}
function rows(){const r=doc.products.filter(p=>(!onlyPending||!itemOk(p))&&normalize(p.name+' '+p.ean).includes(normalize(filter)));$('#rows').innerHTML=r.map(productHtml).join('')||'<tr><td colspan="7"><p>Nenhum produto encontrado.</p></td></tr>';$$('.product').forEach(bindProductRow)}
function bindProductRow(el){let p=doc.products.find(x=>x.id===Number(el.dataset.id));const upd=()=>{el.querySelector('[data-k="review"]').checked=p.review&&p.rights&&!p.photo_stale;el.querySelector('[data-k="origin"]').value=p.origin;let source=el.querySelector('[data-k="source"]');source.value=p.source;source.title=p.source;source.placeholder=p.origin==='Gerada por IA'?'Ferramenta de IA (opcional)':'Site ou fornecedor';el.querySelector('[data-item-status]').innerHTML=badge(itemStatus(p),itemOk(p)?'good':'warn');el.querySelector('[data-search]').href='https://www.google.com/search?tbm=isch&q='+encodeURIComponent((p.ean?p.ean+' ':'')+p.name+' embalagem foto oficial');let f=el.querySelector('[data-failed]');if(f)f.textContent=p.search_failed?'Não encontrada ✓':'Não encontrei';refreshCounts();change()};el.querySelectorAll('[data-k]').forEach(input=>{input.addEventListener(input.type==='checkbox'||input.tagName==='SELECT'||input.dataset.k==='source'?'change':'input',()=>{let k=input.dataset.k;if(k==='name')input.title=input.value;if(k==='source'&&p.origin!=='Gerada por IA'&&input.value!==p.source&&looksLikeImageLink(input.value)){let link=input.value;input.value=p.source;openReplacePhoto(p,link,true);return}if(k==='review'){if(input.checked){let error=conferProduct(p);if(error){input.checked=false;toast(error);return}el.querySelector('[data-k="origin"]').value=p.origin}else{p.review=false;p.rights=false}}else{updateProduct(p,k,input.value)}upd();if(k==='review'&&onlyPending&&itemOk(p)){rows();refreshCounts()}})});let expand=el.querySelector('[data-expand-photo]');if(expand)expand.onclick=()=>openPhoto(p,el);el.querySelector('[data-history]').onclick=()=>openProductHistory(p,el);let replaceButton=el.querySelector('[data-photo]');if(replaceButton)replaceButton.onclick=()=>openReplacePhoto(p);let loadSource=el.querySelector('[data-load-source]');if(loadSource)loadSource.onclick=()=>openReplacePhoto(p,el.querySelector('[data-k="source"]').value,true);let web=el.querySelector('[data-web-search]');if(web)web.onclick=()=>webMissing(p)||visionState?.configured?lookupWebPhotos([p],true):openVisionConfig();let fail=el.querySelector('[data-failed]');if(fail)fail.onclick=()=>{p.search_failed=!p.search_failed;upd();if(p.search_failed)toast('Produto incluído na busca por IA.');}}
function models(kind){return library.filter(p=>p.kind===kind)}
function promptOptions(kind){return models(kind).map(p=>'<option value="'+safe(p.id)+'" '+(kind==='art'&&p.text===doc.art_prompt?'selected':'')+'>'+safe(p.name)+'</option>').join('')}
function libraryView(){const kinds=promptKindFilter==='all'?['art','search','vision']:[promptKindFilter];return '<div class="library-controls"><div class="tools"><select id="library-filter"><option value="all">Todos os modelos</option><option value="art" '+(promptKindFilter==='art'?'selected':'')+'>Artes</option><option value="search" '+(promptKindFilter==='search'?'selected':'')+'>Busca manual de fotos</option><option value="vision" '+(promptKindFilter==='vision'?'selected':'')+'>Seleção automática de fotos</option></select></div><button id="new-prompt" class="primary">+ Novo prompt</button></div>'+kinds.map(k=>'<div class="library-group"><h3>'+(k==='art'?'Artes temáticas':k==='vision'?'Seleção automática de fotos':'Busca manual de fotos')+'</h3><div class="library-grid">'+models(k).map(p=>'<article class="prompt-card"><h3>'+safe(p.name)+'</h3><div class="prompt-body">'+safe(p.text)+'</div><div class="tools">'+(k==='vision'?'<button class="small" data-vision-model="'+safe(p.id)+'">Definir padrão</button>':'')+(k==='art'&&editable()?'<button class="small primary" data-use-model="'+safe(p.id)+'" >Gerar arte com este prompt</button>':'')+'<button class="small" data-edit-model="'+safe(p.id)+'">Editar</button><button class="small" data-copy-model="'+safe(p.id)+'">Copiar</button></div></article>').join('')+'</div></div>').join('')}
function openPromptDialog(model=null,prefill=null){promptEdit=model;$('#prompt-title').textContent=model?'Editar modelo':'Novo prompt';$('#prompt-name').value=model?.name||prefill?.name||'';$('#prompt-kind').value=model?.kind||prefill?.kind||'art';$('#prompt-kind').disabled=!!model;$('#prompt-text').value=model?.text||prefill?.text||'';$('#prompt-error').textContent='';$('#prompt-dialog').showModal()}
async function persistModel(){let name=$('#prompt-name').value.trim(),kind=$('#prompt-kind').value,text=$('#prompt-text').value.trim();if(!name||name.length>80||!text||text.length>(kind==='art'?5000:3000)){$('#prompt-error').textContent='Informe um nome e instruções válidas.';return}let data={id:promptEdit?.id,revision:promptEdit?.revision,name,kind,text};try{if(demo){let id=data.id||('p-'+Date.now()+'-'+Math.random().toString(36).slice(2,8));let entry={...data,id,revision:(promptEdit?.revision||0)+1};library=library.filter(p=>p.id!==id).concat(entry);try{localStorage.setItem('ikeda-prompts-v5',JSON.stringify(library))}catch(e){toast('Modelo mantido nesta sessão; armazenamento do navegador indisponível.')}}else{let out=await request('/api/prompts',data);library=out.prompts}$('#prompt-dialog').close();render();toast('Modelo salvo na biblioteca.')}catch(e){$('#prompt-error').textContent=e.message}}
function useArtModel(id){if(!editable())return;let m=models('art').find(p=>p.id===id);if(!m)return;openGenerator(id)}
function openSearchDialog(){let targets=doc.products.filter(p=>p.search_failed);if(!targets.length||!editable())return;$('#search-targets').textContent=targets.length+' produto(s): '+targets.map(p=>p.name).join(', ');$('#search-template').innerHTML=promptOptions('search');let first=models('search')[0];$('#search-prompt').value=first?.text||PRODUCT_DEFAULT;$('#search-dialog').showModal()}
function applySearch(){if(!editable())return;let text=$('#search-prompt').value.trim();if(!text){toast('Informe as instruções de busca.');return}let targets=doc.products.filter(p=>p.search_failed);if(!targets.length)return;targets.forEach(p=>p.ai_prompt=text);change();$('#search-dialog').close();copyText(targets.map(productPrompt).join('\n\n---\n\n'))}
function requireImport(ok,message){if(!ok)throw Error(message)}
function cleanHeader(s){return normalize(s).trim().replace(/[\s_-]+/g,' ')}
function offer(name,old,promo,ean=''){
 name=String(name??'').trim();ean=String(ean??'').trim();let a=cents(String(old??'')),b=cents(String(promo??''));
 requireImport(name&&name.length<=1000,'Produto sem descrição válida.');
 requireImport(Number.isInteger(a)&&Number.isInteger(b)&&a>0&&b>0&&b<=a,'Confira os preços de '+name+'.');
 requireImport(eanOk(ean),'EAN inválido em '+name+'. Revise a planilha.');
 return {name,ean,old:a,price:b};
}
function exact15(products,heading=''){requireImport(validProductCount(products.length),'Use 9, 12 ou 15 produtos. Encontrados: '+products.length+'.');return {products,heading:heading.slice(0,1000)}}
function parseCsv(text){
 text=text.replace(/^\uFEFF/,'');let line=text.split(/\r?\n/,1)[0],delimiter=line.includes(';')?';':',',parsed=[],row=[],field='',quoted=false;
 for(let i=0;i<text.length;i++){let ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){field+='"';i++}else if(ch==='"')quoted=false;else field+=ch}else if(ch==='"'&&!field)quoted=true;else if(ch===delimiter){row.push(field);field=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(field);parsed.push(row);row=[];field=''}else field+=ch}
 requireImport(!quoted,'CSV com aspas não fechadas.');if(field||row.length){row.push(field);parsed.push(row)}
 parsed=parsed.filter(r=>r.some(v=>v.trim()));let headers=(parsed.shift()||[]).map(cleanHeader),index=(...keys)=>headers.findIndex(h=>keys.includes(h)),a=index('description','descricao','produto','nome','nome do produto'),b=index('old price','de','preco de','preco anterior'),c=index('promo price','por','preco por','preco promocional'),d=index('ean','gtin','codigo de barras');
 requireImport([a,b,c].every(i=>i>=0),'CSV precisa de Produto, De e Por (EAN opcional).');
 return exact15(parsed.map(r=>offer(r[a],r[b],r[c],d>=0?r[d]:'')))
}
async function odsXml(bytes){
 const v=new DataView(bytes),len=bytes.byteLength;requireImport(len>=22&&len<=15_000_000,'Arquivo ODS inválido ou maior que 15 MB.');
 let e=-1;for(let i=len-22;i>=Math.max(0,len-65557);i--){if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===len){e=i;break}}
 requireImport(e>=0,'Não foi possível abrir o arquivo ODS.');let pos=v.getUint32(e+16,true),count=v.getUint16(e+10,true);
 for(let i=0;i<count;i++){
  requireImport(pos+46<=len&&v.getUint32(pos,true)===0x02014b50,'Arquivo ODS inválido.');
  let flags=v.getUint16(pos+8,true),method=v.getUint16(pos+10,true),size=v.getUint32(pos+20,true),outSize=v.getUint32(pos+24,true),n=v.getUint16(pos+28,true),extra=v.getUint16(pos+30,true),comment=v.getUint16(pos+32,true),offset=v.getUint32(pos+42,true);
  requireImport(pos+46+n+extra+comment<=len,'Arquivo ODS incompleto.');
  let name=new TextDecoder().decode(new Uint8Array(bytes,pos+46,n));pos+=46+n+extra+comment;
  if(name!=='content.xml')continue;
  requireImport(!(flags&1)&&outSize<=20_000_000&&offset+30<=len&&v.getUint32(offset,true)===0x04034b50,'ODS protegido ou componente inválido.');
  let start=offset+30+v.getUint16(offset+26,true)+v.getUint16(offset+28,true);requireImport(start+size<=len,'Arquivo ODS incompleto.');
  if(method===0){requireImport(size===outSize,'Arquivo ODS inválido.');return new TextDecoder().decode(new Uint8Array(bytes,start,size))}
  requireImport(method===8&&typeof DecompressionStream!=='undefined','Use Chrome ou converta a planilha em CSV.');
  let reader=new Blob([new Uint8Array(bytes,start,size)]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),parts=[],actual=0;
  try{while(true){let {done,value}=await reader.read();if(done)break;actual+=value.byteLength;requireImport(actual<=20_000_000&&actual<=outSize,'Planilha expandida excede o limite.');parts.push(value)}}finally{await reader.cancel().catch(()=>{})}
  requireImport(actual===outSize,'Planilha ODS incompleta.');return await new Blob(parts).text()
 }
 throw Error('Não encontrei o conteúdo da planilha ODS.');
}
function parseOfferMatrix(rows){
 let products=[],heading='',section=false,eanCol=-1;
 for(let cells of rows){while(cells.length<4)cells.push({t:'',n:''});let header=cleanHeader(cells[2].t)==='de'&&cleanHeader(cells[3].t)==='por';if(!section){if(header){section=true;eanCol=cells.findIndex(c=>['ean','gtin','codigo de barras'].includes(cleanHeader(c.t)))}continue}
 if(header)break;let desc=cells[1].t,a=cells[2].n||cells[2].t,b=cells[3].n||cells[3].t;if(!products.length&&desc&&!a&&!b){heading=desc;continue}if(!desc&&!a&&!b){if(products.length)break;continue}requireImport(desc&&a&&b,'Linha de oferta incompleta: '+(desc||'sem descrição'));let e=eanCol>=0?(cells[eanCol]?.t||''):'';products.push(offer(desc,a,b,e))}
 requireImport(section,'Cabeçalho DE/POR não encontrado na primeira aba.');return exact15(products,heading)
}
function parseOdsXml(xml){
 const T='urn:oasis:names:tc:opendocument:xmlns:table:1.0',O='urn:oasis:names:tc:opendocument:xmlns:office:1.0',X='urn:oasis:names:tc:opendocument:xmlns:text:1.0';
 let root=new DOMParser().parseFromString(xml,'application/xml');requireImport(!root.querySelector('parsererror'),'XML da planilha inválido.');
 let sheet=root.getElementsByTagNameNS(T,'table')[0];requireImport(sheet,'Primeira aba não encontrada.');
 let matrix=[];
 for(let row of [...sheet.children].filter(x=>x.namespaceURI===T&&x.localName==='table-row')){
  let cells=[];
  for(let cell of [...row.children].filter(x=>x.namespaceURI===T&&['table-cell','covered-table-cell'].includes(x.localName))){
   let t=[...cell.getElementsByTagNameNS(X,'p')].map(x=>x.textContent).join(' ').trim(),n=cell.getAttributeNS(O,'value')||'',repeat=Math.min(128,Math.max(1,Number(cell.getAttributeNS(T,'number-columns-repeated')||1)));
   for(let j=0;j<repeat&&cells.length<128;j++)cells.push({t,n});if(cells.length>=128)break;
  }
  matrix.push(cells);
 }
 return parseOfferMatrix(matrix)
}
function applyImported(parsed,name){
 registerCatalog(doc);const prior=catalogProducts();
 doc.products=parsed.products.map((p,i)=>{let match=matchCatalog(p,prior);
 return {id:i+1,...p,origin:match?.origin||'Origem incerta',source:match?.source||'',image:match?.image||EMPTY_PHOTO,rights:!!match?.rights,review:false,ai_prompt:'',search_failed:false,...(match?.image&&match.image!==EMPTY_PHOTO?Object.fromEntries(['search_status','search_provider','search_title','search_attempts','search_image_url','search_license',...VISION_KEYS,...PHOTO_KEYS].filter(k=>match[k]!==undefined).map(k=>[k,match[k]])): {})}
 });
 doc.source_file=name.slice(0,260);doc.source_heading=parsed.heading||'';doc.art_ok=false;filter='';onlyPending=false;dirty=true;tab='products';render()
}
async function importSheet(){if(!editable())return;if(webSearchTask){toast('Aguarde a busca atual ou use Parar antes de importar outra planilha.');return;}const file=$('#sheet-file').files?.[0];if(!file){$('#sheet-message').textContent='Selecione um arquivo.';return}if(file.size>15_000_000){$('#sheet-message').textContent='O limite nesta versão é 15 MB.';return}
 $('#sheet-import').disabled=true;$('#sheet-message').textContent='Lendo a planilha…';
 try{let ext=file.name.toLowerCase().split('.').at(-1),parsed=ext==='csv'?parseCsv(await file.text()):ext==='ods'?parseOdsXml(await odsXml(await file.arrayBuffer())):null;requireImport(parsed,'Selecione um arquivo ODS ou CSV.');
 if(!confirm('Importar '+parsed.products.length+' produtos e substituir os itens do rascunho atual? '+(parsed.products.length!==doc.products.length?'A grade mudará para '+gridLabel(parsed.products.length)+'. ':'')+'Confira a validade depois da importação.')){$('#sheet-message').textContent='Importação cancelada.';return}
 if(dirty&&!await save())return;stopWebSearch();applyImported(parsed,file.name);$('#sheet-dialog').close();toast(parsed.products.length+' produtos importados. Buscando fotos pendentes…');if(webSearchHosted())void lookupWebPhotos();else toast('Planilha importada. Abra pelo Iniciar.cmd para buscar fotos automaticamente.');
 }catch(e){$('#sheet-message').textContent=e.message}finally{$('#sheet-import').disabled=false}
}

function artPrompt(){return buildGenerationPrompt(doc.theme,doc.art_prompt)}

function productPrompt(p){return 'Localize uma fotografia real e adequada para este produto: '+p.name+(p.ean?' (EAN '+p.ean+')':'')+'. A busca convencional não encontrou uma imagem satisfatória.\n'+(p.ai_prompt||PRODUCT_DEFAULT)+'\nRetorne links da fonte original e da foto candidata, com marca, variante, peso/unidade e evidência de correspondência. Indique incerteza e condições de uso. Não gere, altere ou invente embalagens.'}
async function copyText(text){
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);toast('Instruções copiadas.');return}}catch(e){}
 const el=document.createElement('textarea');el.value=text;el.style.position='fixed';el.style.left='-9999px';document.body.appendChild(el);el.select();
 try{if(document.execCommand('copy'))toast('Instruções copiadas.');else throw Error()}catch(e){window.prompt('Copie as instruções:',text)}finally{el.remove()}
}
function qualityPanel(disabled){return '<section class="quality-panel"><h3>Padrão visual Ikeda</h3><div id="quality-status" role="status" aria-live="polite" aria-busy="true"><p>Verificando composição…</p></div><div class="tools"><button id="quality-products" type="button" class="small">Revisar produtos e fotos</button></div><label style="margin-top:9px;color:var(--ink)"><input type="checkbox" id="art-ok" '+(doc.art_ok&&doc.quality_standard===QUALITY_STANDARD?'checked':'')+' disabled> Conferi o acabamento, as fotos, o texto e a identidade da campanha</label><p>Verificação automática mede composição; a aprovação visual é sua.</p></section>'}
function qualitySummary(report,headerOnly=false){
 let errors=report.errors||[],photos=report.photos||[],warnings=report.warnings||[];
 let result=headerOnly?report.header?.ok?'Cabeçalho no formato correto.':'Cabeçalho precisa de ajuste.':errors.length?'Há '+errors.length+' ajuste(s) obrigatório(s).':'Composição e legibilidade verificadas.';
 const entries=(arr,kind)=>arr.length?'<ul class="'+kind+'">'+arr.slice(0,5).map(x=>'<li>'+safe(x)+'</li>').join('')+(arr.length>5?'<li>Mais '+(arr.length-5)+' ajuste(s). Confira os produtos.</li>':'')+'</ul>':'';
 return '<p>'+badge(result,(headerOnly?report.header?.ok:!errors.length)?'good':'warn')+'</p>'+(!headerOnly?entries(errors,'quality-errors'):report.header?.ok?'':entries([report.header?.message||'Cabeçalho indisponível'],'quality-errors'))+(headerOnly&&errors.length&&report.header?.ok?'<p>Campanha: '+errors.length+' ajuste(s) pendente(s) antes da conferência final.</p>':'')+(!headerOnly?entries(warnings,'quality-warnings'):'')+(photos.length?'<p>'+photos.length+' foto(s) merecem atenção; prefira maior resolução e vista frontal.</p>'+entries(photos.map(p=>p.name+': '+p.issues.join(', ')),'quality-warnings'):'')+'<p>Confira visualmente título, marca e fidelidade das embalagens.</p>';
}
function showQualityReport(report){let q=$('#quality-status'),a=$('#art-ok');if(!q||!a)return;q.innerHTML=qualitySummary(report);q.setAttribute('aria-busy','false');a.disabled=!editable()||report.errors.length>0;if(report.errors.length&&editable()&&doc.art_ok){doc.art_ok=false;dirty=true;a.checked=false}}
async function confirmArtQuality(e){
 if(!editable())return;let checked=e.target.checked,snapshot=JSON.stringify(doc),campaign=activeId;
 if(!checked){doc.art_ok=false;doc.quality_standard='';change();return}
 e.target.disabled=true;
 try{let audit=(await composePoster(clone(doc),store)).qualityReport;if(activeId!==campaign||JSON.stringify(doc)!==snapshot||tab!=='art')return;if(audit.errors.length){toast('Resolva os ajustes visuais obrigatórios.');showQualityReport(audit);e.target.checked=false;return}doc.art_ok=true;doc.quality_standard=QUALITY_STANDARD;change()}
 catch(err){e.target.checked=false;toast('Não foi possível conferir a arte.')}
}
function artView(){let d=editable()?'':'disabled',m=models('art').find(p=>p.text===doc.art_prompt),t=getTemplate(doc.art_ref,store);let description=t?.generation?.promptName||m?.name||'Prompt personalizado';return visualTemplatePanel()+'<div class="prompt-summary"><div><h3>Prompt da campanha</h3><p class="muted">'+safe(description)+'</p>'+(t?.generation?.mode==='simulation'?'<p class="muted">Template criado em modo de demonstração.</p>':'')+'</div>'+(editable()?'<button id="edit-campaign-prompt" class="small">Editar / gerar</button>':'')+'</div>'+modulePanel()+qualityPanel(d)}

function showValue(field,v){
 if(field==='vision_status')return ({selected:'Selecionada',rejected:'Nenhuma recomendada',unavailable:'Sem análise',off:'Desativada',not_run:'Não executada'})[v]||String(v??'');
 if(field==='vision_audit'&&v){try{return JSON.parse(v).map(x=>x.source+' · '+x.quality+'/100 · '+({compatible:'Compatível',uncertain:'Identidade incerta',mismatch:'Incompatível'})[x.identity]+' · '+x.reason).join(' | ')}catch(e){return 'Registro de avaliação'}}
 return ['old','price'].includes(field)?money(v):typeof v==='boolean'?(v?'Sim':'Não'):String(v??'')
}
function eventList(o){return '<div class="timeline">'+o.events.map(e=>'<div class="event"><h3>'+safe(actionNames[e.action]||e.action)+' · v'+e.version+'</h3><div class="muted">'+safe(e.actor_name)+' · '+safe(timed(e.at))+'</div>'+(e.reason?'<p>'+safe(e.reason)+'</p>':'')+(e.detail.length?'<details><summary class="muted">'+e.detail.length+' alteração(ões)</summary><div class="changes">'+e.detail.map(x=>'<div>'+safe((x.name?x.name+' · ':'')+(fieldNames[x.field]||x.field||'Ocorrência')+': '+showValue(x.field,x.before)+' → '+showValue(x.field,x.after))+'</div>').join('')+'</div></details>':'')+'</div>').join('')+'</div>'}
function reviewView(){let o=c(),events=o.events,approval=events.find(e=>e.action==='approve'&&e.version===o.version),release=events.find(e=>e.action==='release'&&e.version===o.version),currentApproved=approval&&!['correction','draft','pending'].includes(o.state);let actions='';
 if(editable()||o.state==='pending')actions='<button id="confirm-promotion" class="primary" '+(!valid()?'disabled':'')+'>Confirmar e liberar promoção</button>';
 if(o.state==='approved')actions='<button id="release" class="primary">Liberar tabloide</button>';
 if(o.state==='released')actions='<button id="published" class="primary">Registrar divulgação (teste)</button>';
 if(['approved','released','published'].includes(o.state))actions+='<button id="report" class="danger">Informar erro</button>';
 const incident=o.incidents.map(i=>'<div class="incident"><div class="tools">'+badge(i.status==='open'?'Ocorrência aberta':'Resolvida',i.status==='open'?'bad':'good')+'<span>Versão '+i.original_version+'</span></div><p style="margin-top:7px">'+safe(i.description)+'</p><div class="muted">'+safe(i.reporter||i.reported_by)+' · '+safe(timed(i.reported_at))+'</div>'+(i.status==='open'&&i.distributed?'<p style="margin-top:6px">Verifique se a arte anterior foi divulgada. Retire ou substitua o material incorreto.</p>':'')+(i.status==='resolved'?'<p>Providência: '+safe(i.resolution)+' · '+safe(i.resolver)+'</p>':'')+(i.status==='open'&&['released','published'].includes(o.state)&&o.version>i.original_version?'<button class="small" style="margin-top:8px" data-resolve="'+i.id+'">Registrar providência</button>':'')+'</div>').join('');
 return '<div class="stats"><div class="stat"><strong>'+count()+'/'+doc.products.length+'</strong><span>Produtos conferidos</span></div><div class="stat"><strong>'+ (doc.art_ok?'Sim':'Não')+'</strong><span>Arte conferida</span></div><div class="stat"><strong>v'+o.version+'</strong><span>Versão atual</span></div></div>'+ (currentApproved?'<div class="success">Aprovada por '+safe(approval.actor_name)+' em '+safe(timed(approval.at))+(release?'<br>Liberada por '+safe(release.actor_name)+' em '+safe(timed(release.at)):'')+'</div>':o.state==='correction'?'<div class="notice">A versão anterior não está mais liberada. Corrija o preço, salve e confirme a nova versão.</div>':editable()&&!valid()?'<div class="notice">Finalize a conferência dos produtos, validade e arte antes de confirmar.</div>':'')+incident+'<div class="tools" style="margin:16px 0">'+actions+'</div><p class="muted">A confirmação registra o responsável, a data e a versão. A divulgação deve ser registrada separadamente. Esta versão é de teste.</p><h3 style="margin-top:22px">Preços desta versão</h3><table class="review-table"><thead><tr><th>Produto</th><th>De</th><th>Por</th><th></th></tr></thead><tbody>'+doc.products.map(p=>'<tr><td>'+safe(p.name)+(p.origin==='Gerada por IA'?'<div class="muted">Imagem gerada por IA</div>':'')+'</td><td>'+money(p.old)+'</td><td>'+money(p.price)+'</td><td>'+badge(itemOk(p)?'OK':'Pendente',itemOk(p)?'good':'warn')+'</td></tr>').join('')+'</tbody></table><h3 style="margin-top:22px">Rastreabilidade</h3>'+eventList(o)}
function historyResults(){const rows=Object.values(state).filter(o=>scope==='all'||o.store===scope).flatMap(o=>o.history.map(p=>({...p,loja:o.name,campanha:o.doc.name}))).filter(p=>normalize(p.name+' '+p.ean).includes(normalize(query))).sort((a,b)=>b.at.localeCompare(a.at));return (rows.length?'<div class="notice">Último registro de divulgação: '+safe(date(rows[0].start))+' · '+money(rows[0].price)+' · '+safe(rows[0].status||'Registrada')+'<br>Registros de teste, não publicações comerciais reais.</div>'+rows.map(r=>'<div class="packet"><div><h3>'+safe(r.name)+'</h3><p>'+safe(r.loja)+' · '+safe(r.campanha||r.campaign)+' · v'+r.version+' · '+date(r.start)+' a '+date(r.end)+'</p><p>'+safe(r.actor)+' · '+safe(timed(r.at))+' · '+safe(r.status||'Registrada')+'</p></div><strong>'+money(r.price)+'</strong></div>').join(''):'<div class="notice">Nenhuma divulgação registrada para esta pesquisa. Isso não significa que o produto nunca esteve em promoção.</div>')}
function historyView(){return '<div class="history-return"><button id="back-products" class="small">‹ Voltar '+(historyReturn?'ao produto':'aos produtos')+'</button></div><div class="tools">'+searchBox('query',query,'Buscar produto ou EAN')+'<select id="scope"><option value="all">Todas as lojas</option>'+Object.entries(stores).map(([k,v])=>'<option value="'+k+'" '+(scope===k?'selected':'')+'>'+safe(v)+'</option>').join('')+'</select></div><div id="results">'+historyResults()+'</div><h3 style="margin-top:20px">Histórico de alterações — '+safe(c().doc.name)+'</h3>'+eventList(c())}
let reasonAction;
function reasonDialog(action,id){reasonAction={action,id};$('#reason-title').textContent=action==='report'?'Informar preço ou oferta incorreta':action==='return'?'Devolver para correção':'Registrar providência';$('#reason-help').textContent=action==='report'?'Indique o produto e o erro. A versão anterior ficará bloqueada.':action==='return'?'Explique o que precisa ser corrigido.':'Informe como a divulgação anterior foi tratada: retirada, substituição ou confirmação de que não saiu.';$('#reason').value='';$('#reason-dialog').showModal()}
// Visual artwork templates are independent of prompts and commercial data.
function populateNewTemplates(prefer){
 let id=newProfile(),list=visualTemplates().filter(t=>profileTemplateId(t)===id&&(!t.store||t.store===$('#new-store').value));
 $('#new-template').innerHTML=list.map(t=>'<option value="'+safe(t.id)+'">'+safe(t.name)+'</option>').join('')+'<option value="pending">Escolher / gerar depois</option><option value="generate-ai">Gerar novo template com IA</option>';
 $('#new-template').value=list.some(t=>t.id===prefer)||prefer==='pending'||prefer==='generate-ai'?prefer:(id==='general'?'weekly-feirao':list[0]?.id||'generate-ai');
}
function visualTemplatePanel(){
 let available=visualTemplates().filter(t=>profileTemplateId(t)===profileId(doc)),selected=getTemplate(doc.art_ref,store);
 let cards=available.map(t=>{let active=selected?.id===t.id,disabled=!editable()||t.store&&t.store!==store;return '<button type="button" class="template-card '+(active?'selected':'')+'" data-visual-template="'+safe(t.id)+'" aria-pressed="'+active+'" '+(disabled?'disabled':'')+'>'+(t.image?'<img src="'+safe(t.image)+'" alt="">':'<div class="template-thumbnail">'+safe(t.name)+'</div>')+'<div class="template-label"><span>'+safe(t.name)+'</span>'+(active?badge('Selecionado','good'):'')+'</div><span class="template-caption">'+(t.reference?'Cabeçalho da referência'+(t.store?' · Irapuru':''):t.store?'Loja 4 — Irapuru':t.id==='weekly-feirao'?'Vermelho e dourado · qualquer loja':t.generation?.mode==='simulation'?'Arte de teste · prompt salvo':'Arte reutilizável')+'</span></button>'}).join('');
 return referencePanel(doc)+'<section class="template-section"><div class="template-head"><div><h3>Template visual</h3><p class="muted">Selecione a arte sem alterar produtos ou preços.</p></div>'+(editable()?'<div class="template-actions"><button id="generate-template-ai" class="primary">+ Gerar template com IA</button><button id="add-visual-template" class="small">Importar cabeçalho</button></div>':'')+'</div><div class="template-grid">'+cards+'</div><p class="muted" style="margin-top:9px">'+(selected?'Arte selecionada: '+safe(selected.name)+'.':'Nenhum template selecionado.')+' Gere uma nova arte ou escolha outra da biblioteca.</p></section>'
}
function applyVisualTemplate(id){
 if(!editable())return false;let t=getTemplate(id,store);if(!t||profileTemplateId(t)!==profileId(doc)){toast('Este template não está disponível para a loja ou tipo de campanha.');return false}
 if(doc.art_ref===id)return true;
 doc.art_ref=id;doc.theme=t.name;if(t.generation?.promptText)doc.art_prompt=t.generation.promptText;doc.art_ok=false;dirty=true;render();return true
}
function bindVisualTemplates(){$$('[data-reference]').forEach(b=>b.onclick=()=>openReference(b.dataset.reference));
 if($('#generate-template-ai'))$('#generate-template-ai').onclick=()=>openGenerator();
 $$('[data-visual-template]').forEach(b=>b.onclick=()=>applyVisualTemplate(b.dataset.visualTemplate));
 if($('#add-visual-template'))$('#add-visual-template').onclick=()=>{
  templateCandidate=null;$('#visual-template-name').value='';$('#visual-template-file').value='';$('#visual-template-img').hidden=true;$('#visual-template-save').disabled=true;$('#visual-template-error').textContent='';$('#visual-template-dialog').showModal()
 }
}
let templateCandidate=null,templateLoadSeq=0;
$('#visual-template-close').onclick=$('#visual-template-cancel').onclick=()=>{$('#visual-template-dialog').close();templateLoadSeq++};
$('#visual-template-dialog').addEventListener('close',()=>{templateLoadSeq++});
$('#visual-template-file').onchange=async()=>{let seq=++templateLoadSeq,file=$('#visual-template-file').files?.[0];templateCandidate=null;$('#visual-template-save').disabled=true;$('#visual-template-img').hidden=true;if(!file)return;
 try{let data=await readLocalImage(file,5_000_000);if(seq!==templateLoadSeq)return;let image=await posterBitmap(data);if(seq!==templateLoadSeq)return;let result=heroReview(image,geometryFor(doc));if(!result.ok)throw Error(result.message);templateCandidate=data;$('#visual-template-img').src=data;$('#visual-template-img').hidden=false;$('#visual-template-name').value||=$('#visual-template-file').files[0].name.replace(/\.[^.]+$/,'').slice(0,80);$('#visual-template-save').disabled=false;$('#visual-template-error').textContent=''}catch(e){if(seq===templateLoadSeq)$('#visual-template-error').textContent=e.message}
};
$('#visual-template-save').onclick=()=>{
 let name=$('#visual-template-name').value.trim();if(!name||!templateCandidate){$('#visual-template-error').textContent='Informe um nome e selecione a imagem.';return}
 let t={id:'visual-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),name,image:templateCandidate,store:null,profile:profileId(doc)};customTemplates.push(t);let persisted=true;
 try{localStorage.setItem('ikeda-visual-templates-v8',JSON.stringify(customTemplates))}catch(e){persisted=false}
 $('#visual-template-dialog').close();applyVisualTemplate(t.id);toast(persisted?'Template salvo e aplicado.':'Template aplicado nesta sessão. Armazenamento local cheio ou indisponível.')
};

// Mock provider. It never calls a network service or treats the preview as a real AI response.
// The payload is the same information a real image provider would receive later.
let generatorDraft=null,generatorToken=0;
function buildGenerationPrompt(theme,instructions,d=doc){
 let p=campaignProfile(d),g=geometryFor(d);
 return 'Título/tema: '+theme+'\n\n'+instructions+'\n\nPADRÃO VISUAL IKEDA: '+p.style+' Use a referência da família apenas como padrão de acabamento, sem copiar ofertas, datas ou preços. Crie exclusivamente o cabeçalho '+g.heroW+' × '+g.heroH+' px, proporção '+(g.heroW/g.heroH).toFixed(2).replace('.',',')+':1, com título legível, luz editorial e hierarquia. '+(g.profile==='churrasco'?'A faixa lateral decorativa deve ser separada, sem texto, marca ou preços. ':'')+'Não inclua produtos anunciados, embalagens, preços, validade, logotipos inventados nem rodapé. O compositor aplica '+d.products.length+' produtos ('+g.columns+' colunas × 3 linhas), fotos proporcionais, etiquetas de preço e módulos oficiais. Não gere o tabloide inteiro.'
}
function generatorModelOptions(prefer=''){
 return '<option value="">Instruções personalizadas</option>'+models('art').map(m=>'<option value="'+safe(m.id)+'" '+(m.id===prefer?'selected':'')+'>'+safe(m.name)+'</option>').join('')
}
function generatorMessage(msg,error=false){$('#generator-status').textContent=msg;$('#generator-status').classList.toggle('error',error)}
function openGenerator(modelId=null){
 if(!editable()){toast('Crie uma nova versão para alterar a arte.');return}
 let selected=models('art').find(p=>p.id===modelId)||(modelId?null:models('art').find(p=>p.text===doc.art_prompt)||models('art').find(p=>p.id===campaignProfile(doc).prompt));
 let theme=doc.theme||doc.name||'Ofertas da semana';
 if(modelId&&selected)theme=selected.name;
 generatorDraft={campaign:activeId,variant:0,candidate:null,originalRef:doc.art_ref,theme};
 generatorToken++;$('#generator-model').innerHTML=generatorModelOptions(selected?.id||'');$('#generator-model').value=selected?.id||'';
 $('#generator-theme').value=theme.slice(0,80);$('#generator-prompt').value=selected?.text||doc.art_prompt||ART_DEFAULT;
 $('#generator-preview-wrap').hidden=true;$('#generator-apply').disabled=true;$('#generator-run').textContent='Gerar prévia (teste)';$('#generator-run').disabled=false;generatorMessage('');
 $('#generator-dialog').showModal();
}
function invalidateGeneration(){
 if(!generatorDraft)return;
 generatorToken++;generatorDraft.candidate=null;$('#generator-preview-wrap').hidden=true;$('#generator-apply').disabled=true;$('#generator-run').disabled=false;$('#generator-run').textContent='Gerar prévia (teste)';generatorMessage('');
}
function getGenerationInput(){
 let theme=$('#generator-theme').value.trim(),promptText=$('#generator-prompt').value.trim(),model=models('art').find(m=>m.id===$('#generator-model').value);
 if(!theme||theme.length>80)throw Error('Informe o título ou tema do template.');
 if(!promptText||promptText.length>5000)throw Error('Selecione um prompt ou informe instruções de arte.');
 return {theme,promptText,promptId:model?.id||null,promptRevision:model?.revision||null,promptName:model?.name||'Personalizado',promptModified:!!model&&promptText!==model.text,profile:profileId(doc),qualityReferenceIds:[campaignProfile(doc).ref],requestPrompt:buildGenerationPrompt(theme,promptText),width:geometryFor(doc).heroW,height:geometryFor(doc).heroH,variant:generatorDraft.variant}
}
function templatePalette(input){
 if(input.profile&&input.profile!=='general'){let p=PROFILE_DATA[input.profile];return {base:p.base,dark:p.base,light:p.price,price:p.price,accent:p.accent}}
 const t=normalize(input.theme+' '+input.promptText+' '+input.promptName),variants=[
  {base:'#142e45',dark:'#08182c',light:'#2b5370',price:'#173b75',accent:'#eccb7b'},
  {base:'#661a22',dark:'#360d16',light:'#b23d3b',price:'#a01916',accent:'#f4d087'},
  {base:'#174e37',dark:'#092f25',light:'#447e56',price:'#216244',accent:'#e4cb7f'},
  {base:'#593157',dark:'#2c1b39',light:'#976978',price:'#70436e',accent:'#ffe0ad'}
 ];
 let i=/verde|fresc|feira de frescos|hortifruti/.test(t)?2:/natal|vermelh|anivers|feirao/.test(t)?1:/pascoa|lilas|rosa|roxo/.test(t)?3:0;
 // Deliberately deterministic alternates; not generative inference.
 if(input.variant>1)i=(i+(input.variant-1))%variants.length;
 return variants[i]
}
function drawSimulatedHeader(input,palette){
 const canvas=document.createElement('canvas');canvas.width=input.width;canvas.height=input.height;let ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 let bg=input.variant%2===0?ctx.createLinearGradient(W,0,0,H):ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,palette.dark);bg.addColorStop(.52,palette.light);bg.addColorStop(1,palette.base);ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 // Restrained, poster-like composition with a variable title. This is an explicitly simulated schematic header.
 ctx.save();ctx.strokeStyle=palette.accent;ctx.lineWidth=2;ctx.globalAlpha=.72;ctx.strokeRect(30,30,W-60,H-60);ctx.globalAlpha=.25;ctx.strokeRect(38,38,W-76,H-76);
 ctx.beginPath();ctx.moveTo(64,83);ctx.lineTo(W-64,83);ctx.moveTo(64,H-83);ctx.lineTo(W-64,H-83);ctx.stroke();ctx.restore();
 let title=input.theme.toLocaleUpperCase('pt-BR');
 ctx.save();ctx.shadowColor=palette.dark;ctx.shadowBlur=12;ctx.shadowOffsetY=5;posterText(ctx,title,Math.round(W*.075),Math.round(H*.20),Math.round(W*.85),Math.round(H*.60),Math.min(77,Math.round(H*.27)),'#fff1cb','800','center',4);ctx.restore();
 ctx.fillStyle=palette.accent;ctx.fillRect(W*.38,H-65,W*.24,2);
 return {image:canvas.toDataURL('image/jpeg',0.90),palette}
}
async function generateTemplateMock(input){
 let palette=templatePalette(input);
 // Reuse the approved demonstration asset when the exact built-in title is requested.
 // For other titles, create a local preview rather than falsely claiming a generated AI image.
 if(input.profile==='general'&&normalize(input.theme).trim()==='feirao da semana'&&input.variant===1&&artAssets.weekly)return {image:artAssets.weekly,palette:{base:'#6e100d',price:'#a01916'},sample:'example'};
 return {...drawSimulatedHeader(input,palette),sample:'schematic'};
}
async function runGenerator(){
 if(!generatorDraft||!editable()||generatorDraft.campaign!==activeId)return;
 let input;try{generatorDraft.variant++;input=getGenerationInput()}catch(e){generatorDraft.variant--;generatorMessage(e.message,true);return}
 let thisToken=++generatorToken;generatorDraft.candidate=null;$('#generator-preview-wrap').hidden=true;$('#generator-apply').disabled=true;$('#generator-run').disabled=true;generatorMessage('Preparando a prévia de demonstração…');
 try{
  const result=await generateTemplateMock(input);
  if(thisToken!==generatorToken||!generatorDraft)return;
  let candidateCanvas=await composePoster(clone(doc),store,{id:'draft-template',name:input.theme,image:result.image,palette:result.palette});
  if(thisToken!==generatorToken||!generatorDraft)return;
  let report=candidateCanvas.qualityReport;
  generatorDraft.candidate={...result,input,report};
  $('#generator-preview').classList.remove('expanded');$('#generator-expand').textContent='Ampliar prévia';$('#generator-preview').src=candidateCanvas.toDataURL('image/png');$('#generator-quality').innerHTML=qualitySummary(report,true);$('#generator-preview-wrap').hidden=false;$('#generator-apply').disabled=!report.header.ok;$('#generator-run').textContent='Gerar outra versão (teste)';
  generatorMessage('Prévia local pronta. Revise antes de aprovar. Nenhum serviço de IA foi acionado.');
 }catch(e){if(thisToken===generatorToken)generatorMessage('Não foi possível criar a prévia. '+e.message,true)}
 finally{if(thisToken===generatorToken)$('#generator-run').disabled=false}
}
async function approveGenerated(){
 let draft=generatorDraft,candidate=draft?.candidate;if(!editable()||!candidate||!candidate.report?.header?.ok||draft.campaign!==activeId)return false;
 let input=candidate.input;
 const t={id:'visual-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),name:input.theme,image:candidate.image,store:null,profile:input.profile,palette:candidate.palette,generation:{standard:QUALITY_STANDARD,qualityReferenceIds:input.qualityReferenceIds,headerQuality:candidate.report.header,mode:'simulation',provider:'mock-local',promptId:input.promptId,promptRevision:input.promptRevision,promptName:input.promptName,promptModified:input.promptModified,promptText:input.promptText,requestPrompt:input.requestPrompt,width:input.width,height:input.height,variant:input.variant,createdAt:new Date().toISOString()}};
 customTemplates.push(t);let stored=true;
 try{localStorage.setItem('ikeda-visual-templates-v8',JSON.stringify(customTemplates))}catch(e){stored=false}
 generatorDraft=null;generatorToken++;$('#generator-dialog').close();
 doc.art_prompt=input.promptText;tab='art';applyVisualTemplate(t.id);
 let saved=await save();if(!saved)return false;
 toast(stored?'Template de teste aprovado, salvo e aplicado.':'Template aplicado nesta sessão; armazenamento local indisponível.');
 return true
}
function closeGenerator(){generatorDraft=null;generatorToken++;$('#generator-dialog').close()}
$('#generator-close').onclick=$('#generator-cancel').onclick=closeGenerator;
$('#generator-dialog').addEventListener('close',()=>{generatorDraft=null;generatorToken++});
$('#generator-model').onchange=()=>{
 let m=models('art').find(p=>p.id===$('#generator-model').value);
 if(m){if(!$('#generator-theme').value.trim()||$('#generator-theme').value===generatorDraft?.theme){$('#generator-theme').value=m.name.slice(0,80);if(generatorDraft)generatorDraft.theme=$('#generator-theme').value}$('#generator-prompt').value=m.text}
 invalidateGeneration()
};
$('#generator-theme').oninput=$('#generator-prompt').oninput=invalidateGeneration;
$('#generator-expand').onclick=()=>{let img=$('#generator-preview');let expanded=img.classList.toggle('expanded');$('#generator-expand').textContent=expanded?'Reduzir prévia':'Ampliar prévia'};
$('#generator-run').onclick=runGenerator;$('#generator-apply').onclick=approveGenerated;
$('#generator-save-prompt').onclick=()=>{
 if(!generatorDraft||!editable())return;let text=$('#generator-prompt').value.trim(),name=$('#generator-theme').value.trim();if(!text||!name){generatorMessage('Informe o tema e as instruções do prompt.',true);return}
 if(text.length>5000||name.length>80){generatorMessage('Informe um tema de até 80 caracteres e um prompt de até 5.000 caracteres.',true);return}
 let existing=models('art').find(m=>m.name===name&&m.text===text);
 if(existing){$('#generator-model').innerHTML=generatorModelOptions(existing.id);$('#generator-model').value=existing.id;invalidateGeneration();generatorMessage('Este prompt já está salvo na biblioteca.');return}
 let p={id:'p-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),revision:1,name,kind:'art',text};
 library.push(p);let stored=true;
 try{localStorage.setItem('ikeda-prompts-v5',JSON.stringify(library))}catch(e){stored=false}
 $('#generator-model').innerHTML=generatorModelOptions(p.id);$('#generator-model').value=p.id;invalidateGeneration();generatorMessage(stored?'Prompt salvo na biblioteca.':'Prompt salvo nesta sessão; armazenamento local indisponível.');
};

// Photo changes use staged local data. A source page is not an image.
let replacement=null,replacementSeq=0,replacementController=null;
const IMAGE_TYPES=['image/jpeg','image/png','image/webp'];
function imageURL(value){try{let u=new URL(String(value).trim());if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return null;return u.href}catch(e){return null}}
function looksLikeImageLink(value){let url=imageURL(value);if(!url)return false;let u=new URL(url);return /\.(png|jpe?g|webp)(?:$|[?#])/i.test(url)||/\/arquivos\/ids\/|\/images?\/|\/media\//i.test(u.pathname)||/vtexassets\.com$/i.test(u.hostname)}
async function readLocalImage(blob,limit=5_000_000){
 if(!blob||!IMAGE_TYPES.includes((blob.type||'').split(';')[0].toLowerCase()))throw Error('Selecione uma imagem JPG, PNG ou WebP. A página de um produto não é uma imagem.');
 if(!blob.size||blob.size>limit)throw Error('A imagem deve ter até '+(limit/1e6)+' MB.');
 let data=await new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Não foi possível ler a imagem.'));r.readAsDataURL(blob)});
 if(typeof Image!=='undefined'){let img=await posterBitmap(data);if(!img||!img.naturalWidth||!img.naturalHeight)throw Error('O arquivo não é uma imagem válida.')}
 return data
}
function setReplacementMessage(message,error=false){$('#replace-message').textContent=message;$('#replace-message').classList.toggle('error',error)}
function openReplacePhoto(p,url='',autoload=false){
 if(!editable())return;if($('#replace-dialog').open&&replacement?.product===p)return;
 replacementController?.abort();replacementSeq++;replacement={product:p,campaignId:activeId,image:null,source:''};
 $('#replace-name').textContent=p.name||'Produto sem descrição';$('#replace-old').src=p.image;$('#replace-url').value=imageURL(url)||'';$('#replace-file').value='';$('#replace-new').hidden=true;$('#replace-empty').hidden=false;$('#replace-apply').disabled=true;$('#replace-load').disabled=false;setReplacementMessage('');
 $('#replace-dialog').showModal();if(autoload&&imageURL(url))loadReplacementURL();
}
function invalidateReplacement(){replacementController?.abort();replacementController=null;replacementSeq++;if(replacement){replacement.image=null;replacement.source=''}$('#replace-new').hidden=true;$('#replace-empty').hidden=false;$('#replace-apply').disabled=true}
async function stageReplacementBlob(blob,source,seq){
 let data=await readLocalImage(blob);if(seq!==replacementSeq||!replacement)return false;
 replacement.image=data;replacement.source=source;$('#replace-new').src=data;$('#replace-new').hidden=false;$('#replace-empty').hidden=true;$('#replace-apply').disabled=false;setReplacementMessage('Imagem carregada. Compare a embalagem e clique em Usar nova foto.');return true
}
async function loadReplacementURL(){
 if(!replacement)return;
 let url=imageURL($('#replace-url').value);
 if(!url){setReplacementMessage('Cole um endereço http ou https da imagem.',true);return}
 invalidateReplacement();let seq=replacementSeq;const controller=new AbortController();replacementController=controller;
 let timer=setTimeout(()=>controller.abort(),12000);$('#replace-load').disabled=true;setReplacementMessage('Carregando imagem…');
 try{
  const res=await fetch(url,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,redirect:'follow'});
  if(!res.ok)throw Error('O site não disponibilizou a imagem.');
  let contentType=(res.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
  if(!IMAGE_TYPES.includes(contentType))throw Error('Este endereço não retornou uma imagem JPG, PNG ou WebP. Abra a foto no site ou escolha o arquivo.');
  const length=Number(res.headers.get('content-length')||0);if(length>5_000_000)throw Error('A imagem excede 5 MB.');
  let blob;if(res.body?.getReader){let reader=res.body.getReader(),chunks=[],total=0;while(true){let {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>5_000_000){await reader.cancel();throw Error('A imagem excede 5 MB.')}chunks.push(value)}blob=new Blob(chunks,{type:contentType})}else blob=await res.blob();
  await stageReplacementBlob(blob,url,seq)
 }catch(e){if(seq===replacementSeq)setReplacementMessage(e.name==='AbortError'||e.name==='TypeError'?'O navegador não conseguiu importar deste site. Salve ou copie a imagem e use Escolher arquivo / Colar imagem. A foto atual não foi alterada.':e.message,true)}
 finally{clearTimeout(timer);if(seq===replacementSeq){$('#replace-load').disabled=false;replacementController=null}}
}
async function useReplacementFile(file){
 if(!file||!replacement)return;
 invalidateReplacement();$('#replace-load').disabled=false;let seq=replacementSeq;
 try{await stageReplacementBlob(file,file.name||'Imagem colada pelo operador',seq)}catch(e){if(seq===replacementSeq)setReplacementMessage(e.message,true)}
}
function applyReplacement(p,image,source){
 if(!p||!image||image===EMPTY_PHOTO)return false;clearWebMeta(p);clearPhotoMeta(p);p.image=image;p.source=source;p.origin='Foto candidata';p.review=false;p.rights=false;p.photo_stale=false;p.previous_identity='';p.search_failed=false;p.ai_prompt='';doc.art_ok=false;return true
}
function closeReplace(){replacementController?.abort();replacementController=null;replacementSeq++;replacement=null;$('#replace-dialog').close()}
$('#replace-close').onclick=$('#replace-cancel').onclick=closeReplace;
$('#replace-dialog').addEventListener('close',()=>{replacementController?.abort();replacementSeq++;replacement=null});
$('#replace-load').onclick=loadReplacementURL;
$('#replace-url').oninput=()=>{invalidateReplacement();$('#replace-load').disabled=false;setReplacementMessage('Carregue o link para visualizar a nova imagem.')};
$('#replace-url').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();loadReplacementURL()}});
$('#replace-file').onchange=()=>useReplacementFile($('#replace-file').files?.[0]);
$('#replace-dialog').addEventListener('paste',e=>{let f=[...(e.clipboardData?.files||[])].find(x=>IMAGE_TYPES.includes(x.type));if(f){e.preventDefault();useReplacementFile(f)}});
$('#replace-paste').onclick=async()=>{try{if(!navigator.clipboard?.read)throw Error();let original=replacement,items=await navigator.clipboard.read();if(!original||replacement!==original)return;for(let item of items){let type=item.types.find(t=>IMAGE_TYPES.includes(t));if(type){let blob=await item.getType(type);if(replacement===original)await useReplacementFile(blob);return}}setReplacementMessage('Nenhuma imagem na área de transferência. Copie a imagem, não o endereço.',true)}catch(e){setReplacementMessage('Cole com Ctrl+V neste diálogo ou escolha o arquivo salvo.',true)}};
$('#replace-apply').onclick=async()=>{let r=replacement;if(!editable()||!r||r.campaignId!==activeId||!doc.products.includes(r.product)||!r.image)return;let archived=null;
 if(webSearchHosted()){let seq=replacementSeq;$('#replace-apply').disabled=true;setReplacementMessage('Preparando e arquivando a foto…');try{let processed=await compactWebImage(r.image,photoQuality.removeBackground);archived=await archivePhoto(r.image,processed.image||processed,processed.treatment||'preserved');}catch(e){if(seq===replacementSeq){setReplacementMessage('Não foi possível tratar a foto; o original será mantido.');archived={image:r.image,meta:{photo_treatment:'not-archived'}}}}if(seq!==replacementSeq||replacement!==r||r.campaignId!==activeId||!editable())return;}
 if(applyReplacement(r.product,archived?.image||r.image,r.source)){if(archived?.meta)Object.assign(r.product,archived.meta);closeReplace();rows();refreshCounts();change();toast('Nova foto aplicada. Confira os dados do produto.')}};

function bind(){
 $$('[data-doc]').forEach(e=>e.oninput=()=>{doc[e.dataset.doc]=e.value;if(['theme','art_prompt','start','end','name'].includes(e.dataset.doc)){doc.art_ok=false;if($('#art-ok'))$('#art-ok').checked=false}change()});
 if($('#change-visual-template'))$('#change-visual-template').onclick=()=>nav('art');if($('#open-import'))$('#open-import').onclick=()=>{$('#sheet-file').value='';$('#sheet-message').textContent='';$('#sheet-dialog').showModal()};
 if(tab==='campaigns'){$$('[data-new-profile]').forEach(b=>b.onclick=()=>openCampaignDialog(null,b.dataset.newProfile));bindSearch('campaign-filter',v=>{campaignFilter=v;$('#campaign-results').innerHTML=campaignRows();bindCampaignRows()});bindCampaignRows()}
 if(tab==='catalog'){bindSearch('catalog-query',v=>{catalogQuery=v;$('#catalog-results').innerHTML=catalogRows();bindCatalogRows()});bindCatalogRows()}
 if(tab==='products'){rows();$('#web-search-all').onclick=()=>lookupWebPhotos();$('#web-search-stop').onclick=stopWebSearch;$('#vision-configure').onclick=openVisionConfig;$('#photo-quality').onclick=openQualitySettings;$('#photo-treat-local').onclick=treatLocalPhotos;$('#vision-recheck').onclick=()=>lookupWebPhotos(doc.products.filter(webNeedsVision),true);refreshWebSearchPanel();void refreshVisionState();$('#open-preview').onclick=()=>{$('#preview-dialog').showModal();renderPosterInto($('#modal-poster'))};$('#download-products').onclick=downloadPoster;$('#help-search').onclick=openSearchDialog;bindSearch('filter',value=>{filter=value;rows()});$('#filter-status').onchange=e=>{onlyPending=e.target.value==='pending';rows()}}
 if(tab==='art'){bindVisualTemplates();$$('[data-payment]').forEach(e=>e.onchange=()=>{let m=doc.modules.payments,names=new Set(selectedPayments(m));if(e.checked)names.add(e.dataset.payment);else names.delete(e.dataset.payment);m.selected=PAYMENT_OPTIONS.map(o=>o.name).filter(n=>names.has(n));m.text=m.selected.join(' · ');doc.art_ok=false;$('#art-ok').checked=false;change()});$$('[data-module-enabled]').forEach(e=>e.onchange=()=>{let m=doc.modules[e.dataset.moduleEnabled];m.enabled=e.checked;if(e.dataset.moduleEnabled==='payments')$$('[data-payment]').forEach(b=>b.disabled=!e.checked||!editable());else $('#mod-text-'+e.dataset.moduleEnabled).disabled=!e.checked||!editable();doc.art_ok=false;$('#art-ok').checked=false;change()});$$('[data-module-text]').forEach(e=>e.oninput=()=>{doc.modules[e.dataset.moduleText].text=e.value;doc.art_ok=false;$('#art-ok').checked=false;change()});$('#art-ok').onchange=confirmArtQuality;if($('#quality-products'))$('#quality-products').onclick=()=>nav('products');if($('#edit-campaign-prompt'))$('#edit-campaign-prompt').onclick=()=>openGenerator();}
 if(tab==='review'){if($('#confirm-promotion'))$('#confirm-promotion').onclick=confirmPromotion;if($('#release'))$('#release').onclick=()=>act('release');if($('#published'))$('#published').onclick=()=>{if(confirm('Registrar divulgação simulada desta versão? Nenhuma arte será publicada.'))act('published')};if($('#report'))$('#report').onclick=()=>reasonDialog('report');if($('#return'))$('#return').onclick=()=>reasonDialog('return');$$('[data-resolve]').forEach(b=>b.onclick=()=>reasonDialog('resolve',Number(b.dataset.resolve)))}
 if(tab==='library'){$('#library-filter').onchange=e=>{promptKindFilter=e.target.value;render()};$('#new-prompt').onclick=()=>openPromptDialog();$$('[data-vision-model]').forEach(b=>b.onclick=()=>{if(webSearchTask){toast('Aguarde a busca atual.');return}openQualitySettings();$('#quality-model').value=b.dataset.visionModel});$$('[data-use-model]').forEach(b=>b.onclick=()=>useArtModel(b.dataset.useModel));$$('[data-edit-model]').forEach(b=>b.onclick=()=>openPromptDialog(library.find(p=>p.id===b.dataset.editModel)));$$('[data-copy-model]').forEach(b=>b.onclick=()=>copyText(library.find(p=>p.id===b.dataset.copyModel).text))}
 if(tab==='history'){$('#back-products').onclick=returnToProducts;bindSearch('query',value=>{query=value;$('#results').innerHTML=historyResults()});$('#scope').onchange=e=>{scope=e.target.value;$('#results').innerHTML=historyResults()}}
}
$('#quality-close').onclick=$('#quality-cancel').onclick=()=>$('#quality-dialog').close();$('#quality-save').onclick=saveQualitySettings;
$('#new-profile').onchange=()=>updateNewProfile();$('#new-use-dates').onclick=()=>{let n=nextPeriod(newProfile());if(n){$('#new-start').value=n.start;$('#new-end').value=n.end}};$('#new-see-ref').onclick=()=>openReference(newProfile());$('#reference-close').onclick=()=>$('#reference-dialog').close();$('#new-store').onchange=()=>populateNewTemplates($('#new-template').value);$('#new-campaign').onclick=()=>openCampaignDialog(null);$('#new-close').onclick=$('#new-cancel').onclick=()=>$('#campaign-dialog').close();$('#new-create').onclick=createCampaign;
$('#prompt-close').onclick=$('#prompt-cancel').onclick=()=>$('#prompt-dialog').close();$('#prompt-save').onclick=persistModel;
$('#search-close').onclick=$('#search-cancel').onclick=()=>$('#search-dialog').close();$('#search-template').onchange=e=>{let selected=library.find(p=>p.id===e.target.value);if(selected)$('#search-prompt').value=selected.text};$('#search-apply').onclick=applySearch;
$('#preview-close').onclick=()=>$('#preview-dialog').close();$('#download-modal').onclick=$('#download-side').onclick=downloadPoster;
let photoContext=null;
function openPhoto(p,row){
 photoContext={p,row};$('#photo-name').textContent=p.name||'Produto sem descrição';$('#photo-ean').textContent=p.ean?'EAN '+p.ean:'EAN não informado';$('#photo-size').textContent='Carregando dimensões…';let img=$('#zoom-image');img.onload=()=>{$('#photo-size').textContent=img.naturalWidth+' × '+img.naturalHeight+' px · resolução cadastrada'};img.src=p.image;
 $('#photo-stage').classList.remove('zoomed');$('#photo-zoom').textContent='Ampliar 2×';
 $('#photo-origin').textContent=p.origin==='Gerada por IA'?'Origem: imagem declarada como gerada por IA':'Origem: '+p.origin;
 $('#photo-source').textContent=(p.origin==='Gerada por IA'?'Ferramenta: ':'Fonte: ')+(p.source||'Não informada');
 $('#photo-treatment').textContent=photoTreatmentLabel(p.photo_treatment);$('#photo-original-toggle').hidden=!p.photo_original||!p.photo_treated||p.photo_original===p.photo_treated;$('#photo-original-toggle').textContent=p.image===p.photo_original?'Ver tratada':'Ver original';$('#photo-use-version').hidden=!p.photo_original||!p.photo_treated||p.photo_original===p.photo_treated||!editable();$('#photo-use-version').textContent=p.image===p.photo_original?'Usar versão tratada':'Usar versão original';
 $('#photo-warning').textContent=p.photo_stale?'Foto associada anteriormente a '+(p.previous_identity||'outra descrição')+'. Verifique embalagem, marca, peso e variante antes de reutilizar.':'Amplie para conferir marca, embalagem, peso e variante.';
 $('#photo-use').hidden=!p.photo_stale||!editable();$('#photo-replace').hidden=!editable()||!row?.querySelector('[data-photo]');$('#photo-done').className=p.photo_stale&&editable()?'small':'primary';
 $('#photo-dialog').showModal();
}
function photoTreatmentLabel(t){return ({'removed-white':'Fundo branco removido localmente · confira os contornos','transparent':'Foto com transparência original','preserved':'Fundo preservado · recorte seguro não identificado','disabled':'Fundo mantido por configuração','not-archived':'Não foi possível arquivar as duas versões localmente'})[t]||''}
$('#photo-original-toggle').onclick=()=>{let p=photoContext?.p;if(!p?.photo_original)return;let img=$('#zoom-image'),original=img.getAttribute?.('src')===p.photo_original;img.src=original?p.photo_treated:p.photo_original;$('#photo-original-toggle').textContent=original?'Ver original':'Ver tratada'};
$('#photo-use-version').onclick=()=>{let p=photoContext?.p;if(!editable()||!p?.photo_original||!p.photo_treated)return;p.image=p.image===p.photo_original?p.photo_treated:p.photo_original;p.review=false;p.rights=false;doc.art_ok=false;$('#photo-dialog').close();if(tab==='products')rows();change();toast('Versão da foto alterada. Confira novamente.')};
function togglePhotoZoom(){let el=$('#photo-stage');el.classList.toggle('zoomed');$('#photo-zoom').textContent=el.classList.contains('zoomed')?'Ajustar à tela':'Ampliar 2×'}
$('#photo-zoom').onclick=$('#zoom-image').onclick=togglePhotoZoom;
$('#photo-close').onclick=$('#photo-done').onclick=()=>$('#photo-dialog').close();
$('#photo-replace').onclick=()=>{let p=photoContext?.p;$('#photo-dialog').close();if(p)openReplacePhoto(p)};
$('#photo-use').onclick=()=>{if(!editable()||!photoContext||!acceptReassociatedPhoto(photoContext.p)){$('#photo-warning').textContent='Confira a descrição e o EAN antes de reutilizar a foto.';return}$('#photo-dialog').close();rows();refreshCounts();change();toast('Foto associada à descrição atual. Marque Conferido após revisar os dados.')};
$('#vision-close').onclick=$('#vision-cancel').onclick=closeVisionConfig;$('#vision-save').onclick=()=>saveVisionConfig();$('#vision-disable').onclick=()=>saveVisionConfig(true);$('#vision-test').onclick=testVisionConnection;$('#vision-key').oninput=()=>{if($('#vision-key').value)$('#vision-free').checked=false};$('#vision-dialog').addEventListener('cancel',e=>{if(visionBusy)e.preventDefault()});$('#vision-dialog').addEventListener('close',()=>{$('#vision-key').value=''});
$('#sheet-close').onclick=$('#sheet-cancel').onclick=()=>$('#sheet-dialog').close();$('#sheet-import').onclick=importSheet;
$('#login').addEventListener('cancel',e=>{if(!c())e.preventDefault()});
$('#reason-cancel').onclick=()=>$('#reason-dialog').close();$('#reason-ok').onclick=async()=>{let reason=$('#reason').value.trim();if(!reason){toast('Informe o motivo.');return}if(await act(reasonAction.action,{reason,incident:reasonAction.id}))$('#reason-dialog').close()};
$$('.nav button[data-tab]').forEach(b=>b.onclick=()=>nav(b.dataset.tab));$('#vision-global').onclick=openVisionConfig;
$('#store').onchange=e=>{let to=e.target.value;if(tab==='campaigns'){campaignStore=to;render();return}if(!editable()||!stores[to]){e.target.value=store;return}if(to===store)return;if(!confirm('Alterar a loja desta campanha e atualizar os dados do rodapé?')){e.target.value=store;return}store=to;if(!getTemplate(doc.art_ref,to))doc.art_ref='pending';let defaults=defaultModules(to);for(const m of MODULES)if(m.key!=='illustrative'){defaults[m.key].enabled=doc.modules[m.key].enabled;doc.modules[m.key]=defaults[m.key]}doc.art_ok=false;historyReturn=null;change();render()};
$('#switch').onclick=async()=>{if(dirty&&!await save())return;$('#pin').value='';$('#login-error').textContent='';$('#login').showModal()};
$('#sign-in').onclick=async()=>{let user=$('#login-user').value,pin=$('#pin').value;try{if(demo){if(pin!==(user==='gerente'?'4321':'1234'))throw Error('Senha de teste incorreta.');load({actor:{id:user,name:user==='gerente'?'Gerente de teste':'Operador de teste',role:user==='gerente'?'manager':'editor'},stores:demoState})}else load(await request('/api/login',{user,pin}));$('#login').close()}catch(e){$('#login-error').textContent=e.message}};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
if(demo)load({actor,stores:demoState});else{request('/api/state').then(load).catch(()=>{$('#login').showModal()})}
void refreshVisionState();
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
