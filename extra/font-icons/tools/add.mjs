// Add a supplied PNG and an optional cleaned SVG. Without an SVG, trace the alpha
// channel to make a first draft. Always compare the draft to the reference.
import { readFileSync as read, writeFileSync as write, existsSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const [id, input, vector] = process.argv.slice(2);
if (!input || !/^[A-Z][A-Z0-9_]{0,62}$/.test(id)) {
  throw Error('Usage: node tools/add.mjs ID reference.png [clean.svg]');
}
const pngSource=resolve(input), svgSource=vector && resolve(vector);
const root=fileURLToPath(new URL('../',import.meta.url));
process.chdir(root);
const original=read('icons.json');
const cfg=JSON.parse(original), magick=process.env.MAGICK || 'magick';
const png='src/png/'+id+'.png', svg='src/svg/'+id+'.svg';
assert.ok(!cfg.icons.some(row=>row.id===id) && !existsSync(png) && !existsSync(svg),'ID already in use');
let next=parseInt(cfg.icons.at(-1).hex,16)+1;
while(cfg.reserved.some(([lo,hi])=>next>=parseInt(lo,16)&&next<=parseInt(hi,16))) next++;
if(next>0xF8FF)throw Error('No more BMP private-use space');
const hex=next.toString(16).toUpperCase();
const call=args=>execFileSync(magick,args,{maxBuffer:16777216});
const pad=[pngSource,'-alpha','on','-background','none','-gravity','center'];
const raster=call([...pad,'-resize','32x32','-extent','32x32','-depth','8','-strip','png32:-']);
const svgData=vector?read(svgSource):traceAlpha();
cfg.icons.push({id,hex});
const updated=JSON.stringify(cfg,null,2)+'\n';
write(png,raster,{flag:'wx'});
try {
  write(svg,svgData,{flag:'wx'});
  try {
    write('icons.json',updated);
    execFileSync(process.execPath,['tools/build.mjs'],{stdio:'inherit'});
  } catch(e) {write('icons.json',original);unlinkSync(svg);throw e;}
} catch(e) {unlinkSync(png);throw e;}
console.log('Added '+id+' at U+'+hex+'. Inspect dist/Preview.html and refine '+svg+' if needed.');

function traceAlpha(){
  const size=128, stride=size+1;
  const mask=call([...pad,'-alpha','extract','-background','black','-filter','Catrom',
    '-resize',size+'x'+size,'-extent',size+'x'+size,'-threshold','50%','-depth','8','gray:-']);
  assert.equal(mask.length,size*size,'Use a single-frame transparent reference');
  const on=(x,y)=>x>=0&&x<size&&y>=0&&y<size&&mask[y*size+x]>0;
  const edges=new Map();
  function line(a,b){if(!edges.has(a))edges.set(a,[]); edges.get(a).push(b);}
  let pixels=0;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(on(x,y)){
    pixels++;
    const p=y*stride+x;
    if(!on(x,y-1))line(p,p+1);
    if(!on(x+1,y))line(p+1,p+1+stride);
    if(!on(x,y+1))line(p+stride+1,p+stride);
    if(!on(x-1,y))line(p+stride,p);
  }
  if(!pixels||pixels>size*size*.97)throw Error('Empty or solid alpha mask. Supply a cleaned SVG as the third argument.');
  const paths=[];
  while(edges.size){
    const first=edges.keys().next().value;
    let key=first,previous,area=0;
    const ring=[];
    do {
      const x=key%stride,y=Math.floor(key/stride);
      ring.push([x,y]);
      const dest=edges.get(key);
      if(!dest)throw Error('Broken alpha boundary');
      // Keep diagonal islands separate by turning right at a shared corner.
      const turn={1:stride,[stride]:-1,'-1':-stride,[-stride]:1}[key-previous];
      const index=Math.max(0,dest.indexOf(key+turn));
      const [next]=dest.splice(index,1);
      if(!dest.length)edges.delete(key);
      area+=x*Math.floor(next/stride)-y*(next%stride);
      previous=key;key=next;
    } while(key!==first);
    if(Math.abs(area)<10)continue;
    let far=0;
    const dist=p=>(p[0]-ring[0][0])**2+(p[1]-ring[0][1])**2;
    for(let i=1;i<ring.length;i++) if(dist(ring[i])>dist(ring[far]))far=i;
    const a=simplify(ring.slice(0,far+1)),b=simplify([...ring.slice(far),ring[0]]);
    const points=a.slice(0,-1).concat(b.slice(0,-1));
    if(points.length<3)continue;
    const xy=p=>p.map(v=>Math.round(40*v)/10).join(' ');
    const blend=(p,q)=>{
      const t=Math.min(.35,2/Math.hypot(p[0]-q[0],p[1]-q[1]));
      return xy(p.map((v,i)=>v+(q[i]-v)*t));
    };
    paths.push(points.map((p,i)=>{
      const before=points[(i+points.length-1)%points.length],after=points[(i+1)%points.length];
      return (i===0?'M':'L')+blend(p,before)+'Q'+xy(p)+' '+blend(p,after);
    }).join('')+'Z');
  }
  if(!paths.length)throw Error('No usable outline. Supply a prepared SVG instead.');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">\n  <title>'+id+'</title>\n  <path fill="#000000" d="'+paths.join('')+'"/>\n</svg>\n';
}

function simplify(points){
  const [x,y]=points[0],dx=points.at(-1)[0]-x,dy=points.at(-1)[1]-y;
  let error=1.18,split=0;
  for(let i=1;i<points.length-1;i++){
    const [u,v]=points[i],d=Math.abs(dy*(u-x)-dx*(v-y))/Math.hypot(dx,dy);
    if(d>error){error=d;split=i;}
  }
  if(!split)return [points[0],points.at(-1)];
  return simplify(points.slice(0,split+1)).slice(0,-1).concat(simplify(points.slice(split)));
}
