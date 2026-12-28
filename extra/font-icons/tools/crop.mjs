// Extract one reference from a regular Unity atlas with a top-down exported image.
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const [json, image, target, tileArg='32']=process.argv.slice(2);
if(!target)throw Error('Usage: node tools/crop.mjs sprite.json atlas.webp reference.png [cellSize]');
const tile=Number(tileArg),s=JSON.parse(readFileSync(json,'utf8')),rd=s.m_RD,t=rd.m_TextureRect;
const magick=process.env.MAGICK||'magick';
const [w,h]=execFileSync(magick,['identify','-format','%w %h',resolve(image)],{encoding:'utf8'}).split(' ').map(Number);
const cx=t.m_X+t.m_Width/2,cy=h-(t.m_Y+t.m_Height/2);
const left=Math.floor(cx/tile)*tile,top=Math.floor(cy/tile)*tile;
if(!Number.isInteger(tile)||tile<1||!Number.isFinite(cx+cy)||w%tile||h%tile||
   left<0||top<0||left+tile>w||top+tile>h||Math.abs(cx-left-tile/2)>1||Math.abs(cy-top-tile/2)>1||
   !(t.m_Width>0&&t.m_Height>0&&t.m_Width<=tile&&t.m_Height<=tile)||rd.m_SettingsRaw!==64)
  throw Error('This export does not match the supported unrotated grid. Inspect the new atlas before cropping.');
const crop=execFileSync(magick,[resolve(image),'-crop',tile+'x'+tile+'+'+left+'+'+top,'+repage','-strip','png32:-']);
writeFileSync(target,crop,{flag:'wx'});
console.log(JSON.stringify({id:s.m_Name,texture:rd.m_Texture,left,top,tile}));
