// Keep the early theme initialization, without allowing inline scripts in production.
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const html = readFileSync('dist/index.html', 'utf8');
const script = html.match(/<script>([\s\S]+?)<\/script>/);
if (!script || !script[1].includes('spacium.theme')) throw Error('Review the theme bootstrap before release');
const name = 'theme-' + createHash('sha256').update(script[1]).digest('hex').slice(0,16) + '.js';
writeFileSync('dist/assets/'+name, script[1], {flag:'wx'});
writeFileSync('dist/index.html', html.replace(script[0], '<script src="/assets/'+name+'"></script>'));
