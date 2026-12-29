// Independent pure-pixel and policy tests (no real photos, API, private data or node modules).
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const app=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
const ctx=vm.createContext({normalize:x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),photoQuality:{model:'auto'}});
const fn=app.slice(app.indexOf('function neutralBackgroundMask('),app.indexOf('async function compactWebImage('));
const model=app.slice(app.indexOf('function productVisionModel('),app.indexOf('function qualityFor('));
vm.runInContext(fn+model,ctx);
const mask=(pixels,w=80,h=80)=>ctx.neutralBackgroundMask(pixels,w,h);
function fixture(bg,fg,body=(x,y)=>x>=20&&x<60&&y>=15&&y<65){let arr=new Uint8ClampedArray(80*80*4);for(let y=0;y<80;y++)for(let x=0;x<80;x++)arr.set(body(x,y)?fg:bg,(y*80+x)*4);return arr;}
let a=fixture([255,255,255,255],[232,182,12,255]);
// White label wholly inside the yellow foreground must survive.
for(let y=29;y<35;y++)for(let x=30;x<44;x++)a.set([255,255,255,255],(y*80+x)*4);
let b=mask(a);assert.equal(b.kind,'removed-white');assert.equal(b.mask[0],1);assert.equal(b.mask[32*80+36],0);assert.equal(b.mask[20*80+24],0);
assert.equal(mask(fixture([48,49,52,255],[220,180,0,255])),null,'Dark/complex backdrop retained');
assert.equal(mask(fixture([255,255,255,255],[235,235,235,255])),null,'Pale indistinct silhouette retained');
assert.equal(mask(fixture([255,255,255,255],[252,252,252,255])),null,'White packaging not guessed');
assert.equal(mask(fixture([0,0,0,0],[250,250,250,255])).kind,'transparent');
assert.equal(mask(fixture([255,255,255,255],[220,180,0,255],(x,y)=>x<45&&y>=10&&y<65)),null,'Edge-touching foreground retained');
assert.equal(ctx.productVisionModel({name:'Pimentão amarelo kg'}),'vision-hortifruti-v1');
assert.equal(ctx.productVisionModel({name:'Alcatra bovina kg'}),'vision-carnes-v1');
assert.equal(ctx.productVisionModel({name:'Suco de uva integral 1 L'}),'vision-industrializados-v1');
assert.equal(ctx.productVisionModel({name:'Café Brasileiro 500 g'}),'vision-industrializados-v1');
ctx.photoQuality.model='chosen';assert.equal(ctx.productVisionModel({name:'Alcatra kg'}),'chosen');
console.log('Photo policy and pixel processing: white background, protected interior whites, alpha, ambiguous/complex backgrounds, category defaults and override passed.');
