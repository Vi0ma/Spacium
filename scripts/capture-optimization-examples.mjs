import {mkdir,readFile,writeFile} from 'node:fs/promises';
const report=JSON.parse(await readFile(new URL('../.local/optimization-validation/results.json',import.meta.url),'utf8'));
if(report.results.some(r=>r.status!=='PASS'))throw new Error('Complete the optimization browser suite first');
const directory=new URL('../samples/optimization/',import.meta.url);await mkdir(directory,{recursive:true});
const measurements=[];
for(const {scenario,snapshot} of report.projects){
  const input={scenario,space:snapshot.space,objects:snapshot.objects.map(b=>({...b,position:{x:0,y:0,z:0},orientation:b.allowedOrientations.includes('XYZ')?'XYZ':b.allowedOrientations[0],unplaced:false}))};
  const response=await fetch((process.env.BASE_URL||'http://127.0.0.1:5173')+'/api/optimizations/preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
  if(!response.ok)throw new Error(await response.text());const result=await response.json();
  await writeFile(new URL(scenario.toLowerCase()+'-input.json',directory),JSON.stringify(input,null,2)+'\n');
  await writeFile(new URL(scenario.toLowerCase()+'-result.json',directory),JSON.stringify(result,null,2)+'\n');
  measurements.push({scenario,inputCount:input.objects.length,...result.metrics,executionTimeMs:result.executionTimeMs,evaluatedCandidates:result.evaluatedCandidates});
}
await writeFile(new URL('measurements.json',directory),JSON.stringify({capturedAt:new Date().toISOString(),measurements},null,2)+'\n');
console.log(JSON.stringify(measurements,null,2));
