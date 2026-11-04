import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const require=createRequire(new URL('../.local/browser/package.json',import.meta.url));
const {chromium,expect:pwExpect}=require('@playwright/test'),expect=pwExpect.configure({timeout:30000});
const base='http://127.0.0.1:5173',out=new URL('../.local/editor-4c/',import.meta.url);await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']}),page=await browser.newPage({viewport:{width:1800,height:1200}}),results=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
async function api(path,method='GET',data){const token=(await(await page.request.get(base+'/api/auth/csrf')).json()).token;return page.request.fetch(base+'/api'+path,{method,data,headers:{'X-CSRF-TOKEN':token}});}
const shapes=[{type:'BOX',width:200,height:200,depth:200},{type:'CYLINDER',radius:100,height:200,segments:24},{type:'PRISM',vertices:[{x:0,z:0},{x:200,z:0},{x:0,z:200}],height:200,closed:true},{type:'EXTRUDED_POLYGON',vertices:[{x:0,z:0},{x:200,z:0},{x:200,z:80},{x:80,z:80},{x:80,z:200},{x:0,z:200}],height:200,closed:true}];
const field=page.getByRole('spinbutton',{name:/^X\b/});
try{
 assert.equal((await api('/auth/register','POST',{email:`editor4c-perf-${Date.now()}@example.test`,displayName:'Editor performance',password:randomUUID()})).status(),201);
 for(const count of [10,50,100]){
  const objects=Array.from({length:count},(_,i)=>({id:randomUUID(),name:'Performance cargo '+i,sku:'PERF-'+i,instanceReference:'INSTANCE-'+i,description:'Real mixed editor benchmark',size:{width:200,height:200,depth:200},geometry:shapes[i%4],appearance:{color:['#dba968','#407ab3','#328b96','#a276a3'][i%4],finish:'MATTE'},weightGrams:1000,allowedOrientations:['XYZ','ZYX'],orientation:'XYZ',stackable:i%4===0,fragile:false,locked:false,unplaced:false,position:{x:500+(i%10)*500,y:0,z:500+Math.floor(i/10)*500}}));
  const started=performance.now(),r=await api('/projects','POST',{name:`4C ${count} mixed objects`,scenario:'CONTAINER',space:{size:{width:6000,height:2000,depth:6000},maxWeightGrams:1000000},objects,version:0});assert.equal(r.status(),201,await r.text());const project=await r.json(),createApiMs=performance.now()-started;
  await page.goto(base+'/studio/'+project.id);await expect(page.locator('.object-row')).toHaveCount(count);await page.getByRole('button',{name:'Split View',exact:true}).click();await page.getByRole('button',{name:'Direct Drag mode',exact:true}).click();await page.getByRole('button',{name:'Show Object Labels',exact:true}).click();await expect(page.locator('[data-top-object-id]')).toHaveCount(count);await page.locator(`.scene-branch[data-object-id="${objects[0].id}"] > .scene-entry > .object-row`).click();
  const svg=page.getByRole('img',{name:'Top view spatial editor',exact:true}),xy=async(x,z)=>svg.evaluate((svg,p)=>{const v=svg.createSVGPoint();v.x=p.x;v.y=p.z;const q=v.matrixTransform(svg.getScreenCTM());return {x:q.x,y:q.y};},{x,z});
  const samples=[];
  for(let n=0;n<3;n++){
   const oldX=Number(await field.inputValue()),a=await xy(oldX+100,600),b=await xy(oldX+200,600);await page.mouse.move(a.x,a.y);await page.mouse.down();const t=performance.now();await page.mouse.move(b.x,b.y,{steps:6});await expect.poll(async()=>Number(await field.inputValue())).toBeGreaterThan(oldX);const duringMs=performance.now()-t;await page.mouse.up();const moved=Number(await field.inputValue());assert(moved>=oldX+90&&moved<=oldX+110);samples.push(duringMs);await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(field).toHaveValue(String(oldX));
  }
  const frames=await page.evaluate(()=>new Promise(resolve=>{const intervals=[];let previous=performance.now(),start=previous;function tick(now){intervals.push(now-previous);previous=now;if(now-start<2000)requestAnimationFrame(tick);else{intervals.sort((a,b)=>a-b);resolve({medianFrameMs:intervals[Math.floor(intervals.length/2)],p95FrameMs:intervals[Math.floor(intervals.length*.95)],animationCallbacksPerSecond:intervals.length*1000/(now-start)});}}requestAnimationFrame(tick);}));
  const result={count,projectId:project.id,createApiMs,dragInputToInspectorMs:samples,medianDragMs:[...samples].sort((a,b)=>a-b)[1],frames};results.push(result);console.log(JSON.stringify(result));if(count===100)await page.screenshot({path:fileURLToPath(new URL('performance-100-split.png',out)),fullPage:true});
  assert.deepEqual((await(await api('/projects/'+project.id)).json()).objects,project.objects);
 }
 assert.deepEqual(errors,[]);
}catch(e){console.error(e);process.exitCode=1;errors.push(e.message);await page.screenshot({path:fileURLToPath(new URL('performance-failure.png',out)),fullPage:true});}
finally{await writeFile(new URL('performance.json',out),JSON.stringify({runAt:new Date().toISOString(),results,errors,environment:'Windows, native backend Java 21, installed headless Chrome/SwiftShader, 1800x1200. Three sequential native pointer gesture samples per size; latency includes Playwright transport and six pointer moves. Static split-view animation callback sampling is not a GPU FPS guarantee.'},null,2));await browser.close();}
