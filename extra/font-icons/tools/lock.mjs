// Run only after reviewing the release. Never renumber existing mappings.
import { readFileSync,writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
execFileSync(process.execPath,['tools/build.mjs','--check'],{stdio:'inherit'});
const {icons}=JSON.parse(readFileSync('icons.json','utf8'));
writeFileSync('tools/assignments.lock.json',JSON.stringify(icons.map(({id,hex})=>[id,hex]))+'\n');
