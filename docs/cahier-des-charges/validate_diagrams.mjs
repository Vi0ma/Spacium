import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'file:///C:/tmp/spacium-diagram-tools/node_modules/jsdom/lib/api.js';
const dom=new JSDOM('<!doctype html><html><body></body></html>');
globalThis.window=dom.window;globalThis.document=dom.window.document;
const {default:mermaid}=await import('file:///C:/tmp/spacium-diagram-tools/node_modules/mermaid/dist/mermaid.esm.mjs');
mermaid.initialize({startOnLoad:false,securityLevel:'loose'});
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'diagrams');
const results=[];
for (const file of fs.readdirSync(dir).filter(f=>f.endsWith('.mmd'))) {
  const result=await mermaid.parse(fs.readFileSync(path.join(dir,file),'utf8'));
  results.push({file,valid:!!result,type:result.diagramType});
}
const uml=fs.readFileSync(path.join(dir,'02-cas-utilisation.puml'),'utf8');
results.push({file:'02-cas-utilisation.puml',validation:'Structural review only; no PlantUML runtime',valid:uml.startsWith('@startuml')&&uml.trimEnd().endsWith('@enduml')});
fs.writeFileSync(path.join(dir,'syntax-validation.json'),JSON.stringify(results,null,2));
console.log(JSON.stringify(results,null,2));
