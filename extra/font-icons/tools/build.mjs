// Run from any directory. Nothing is installed or published by this script.
import { readFileSync as read, writeFileSync, mkdirSync, mkdtempSync, rmSync, copyFileSync,
         existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const root=fileURLToPath(new URL('../',import.meta.url));
process.chdir(root);
const cfg=JSON.parse(read('icons.json','utf8')), entries=cfg.icons;
const magick=process.env.MAGICK || 'magick', python=process.env.PYTHON || (process.platform==='win32'?'python':'python3');
const checkOnly=process.argv.includes('--check');
const glyphs=new Set();
let last=0;
assert.ok(cfg.version===1 && entries.length>0, 'Unknown manifest format');
for(const row of entries){
  assert.match(row.id,/^[A-Z][A-Z0-9_]{0,62}$/);
  assert.match(row.hex,/^[0-9A-F]{4}$/);
  const number=parseInt(row.hex,16);
  assert.ok(number>last && number>=0xE000 && number<=0xF8FF,'Keep assignments ascending and unique');
  assert.ok(!cfg.reserved.some(([lo,hi])=>row.hex>=lo && row.hex<=hi),'Code point reserved by a previous release');
  assert.ok(!glyphs.has(row.id),'Duplicate icon ID');
  glyphs.add(row.id);
  const bytes=read('src/png/'+row.id+'.png');
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.ok(bytes.readUInt32BE(16)===32 && bytes.readUInt32BE(20)===32,'Use a 32 × 32 PNG reference for '+row.id);
  assert.ok(existsSync('src/svg/'+row.id+'.svg'), 'Missing SVG for '+row.id);
  last=number;
}
const old=JSON.parse(read('tools/assignments.lock.json','utf8'));
assert.deepEqual(entries.slice(0,old.length).map(x=>[x.id,x.hex]),old,'A released ID changed or disappeared');
const ranges=[];
for(const {hex} of entries){
  const tail=ranges.at(-1);
  if(tail && parseInt(tail[1],16)+1===parseInt(hex,16))tail[1]=hex;
  else ranges.push([hex,hex]);
}
const cssRanges=ranges.map(([a,b])=>'U+'+a+(b===a?'':'-'+b)).join(', ');
const out=mkdtempSync(join(root,'.build-'));
const get=name=>read(join(out,name));
const put=(name,data)=>writeFileSync(join(out,name),data);
const template=name=>read('src/'+name,'utf8');
const cols=6, rows=Math.ceil(entries.length/cols);
try {
  execFileSync(python,['tools/font.py',out],{stdio:'inherit'});
  const images=entries.map(i=>'src/png/'+i.id+'.png');
  execFileSync(magick,['montage',...images,'-tile',cols+'x'+rows,'-geometry','32x32+0+0',
    '-background','none','-strip','-define','webp:lossless=true',join(out,'References.webp')]);
  const sheet=get('References.webp');
  const raw=execFileSync(magick,[join(out,'References.webp'),'-depth','8','rgba:-'],{maxBuffer:16777216});
  assert.equal(raw.length,cols*rows*32*32*4);
  // Compare all visible pixels, ignoring unused RGB in fully transparent areas.
  for(const [index,name] of images.entries()){
    const tile=execFileSync(magick,[name,'-depth','8','rgba:-']);
    for(let i=0;i<1024;i++){
      const target=4*((Math.floor(index/cols)*32+Math.floor(i/32))*cols*32+(index%cols)*32+i%32);
      assert.equal(tile[4*i+3],raw[target+3],name);
      if(tile[4*i+3]) assert.ok(tile.readUInt32BE(4*i)===raw.readUInt32BE(target),name);
    }
  }
  const fontCSS=template('Font.template.css').replace('%FONT%',get('GameIcons.woff2').toString('base64')).replace('%RANGES%',cssRanges);
  const helpCSS=template('Help.template.css').replace('%SHEET%',sheet.toString('base64')).replace('%SIZE%',cols*32+'px '+rows*32+'px');
  const css=fontCSS+'\n'+helpCSS;
  put('GameIcons.css',css);
  put('FontOnly.css',fontCSS);
  assert.deepEqual(Buffer.from(css.match(/woff2;base64,([^"]+)/)[1],'base64'),get('GameIcons.woff2'));
  assert.deepEqual(Buffer.from(css.match(/webp;base64,([^"]+)/)[1],'base64'),sheet);
  const map=entries.map(({id,hex})=>'  '+id+': "\\u'+hex+'"').join(',\n');
  put('icons.mjs',template('icons.template.mjs').replace('%MAP%',map));
  const {icons,replaceIcons}=await import(pathToFileURL(join(out,'icons.mjs')));
  assert.equal(Object.keys(icons).length,entries.length);
  const table=entries.map(({id,hex},n)=>{
    const token='[icon:'+id+']', chr=String.fromCodePoint(parseInt(hex,16));
    assert.equal(replaceIcons('a'+token+token+'!'),'a'+chr+chr+'!');
    return [
      '<tr>',
      '  <td><span class="gi-live" aria-hidden="true">&#x'+hex+';</span> <code>&amp;#x'+hex+';</code></td>',
      '  <td><div class="gi-ref" role="img" aria-label="'+id+' reference" style="background-position: '+(-32*(n%cols))+'px '+(-32*Math.floor(n/cols))+'px;">&#160;</div></td>',
      '  <td><code>[icon:'+id+']</code></td>',
      '</tr>'
    ].join('\n');
  }).join('\n');
  const unknown='[icon:__unknown__] [icon:constructor]';
  assert.equal(replaceIcons(unknown),unknown);
  const wiki=template('Help.template.wiki').replace('%ROWS%',table);
  put('GameIcons-Help.wiki',wiki);
  put('Mapping.csv',['id,unicode,wikitext,game_token,atlas_left_px,atlas_top_px',...entries.map(({id,hex,source})=>
    [id,'U+'+hex,'&#x'+hex+';','[icon:'+id+']',source?.left??'',source?.top??''].join(','))].join('\r\n')+'\r\n');
  const preview=wiki.replace(/'''(.*?)'''/g,'<b>$1</b>').replace(/\n\n/g,'\n<p>');
  put('Preview.html',template('Preview.template.html').replace('%CSS%',css).replace('%HELP%',preview).replace('%COUNT%',String(entries.length)));
  if(checkOnly){
    for(const f of readdirSync(out)){
      assert.ok(read(join('dist',f)).equals(get(f)),f+' is stale or the build tools differ');
    }
  }else{
    mkdirSync('dist',{recursive:true});
    for(const f of readdirSync(out))copyFileSync(join(out,f),join('dist',f));
  }
  console.log((checkOnly?'Verified':'Built')+' '+entries.length+' icons, '+cssRanges+' / '+get('GameIcons.woff2').length+' bytes WOFF2 / '+Buffer.byteLength(css)+' bytes CSS.');
} finally {
  rmSync(out,{recursive:true,force:true});
}
