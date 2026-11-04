import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
const require=createRequire(new URL('../.local/browser/package.json',import.meta.url)),{chromium,expect}=require('@playwright/test');
const base='http://127.0.0.1:5173',out=new URL('../.local/rotation/',import.meta.url),browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']}),page=await browser.newPage({viewport:{width:1800,height:1200}}),errors=[];let requests=0;
page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/\/api\/furniture\/.+\/(model|variants\/\w+)$/.test(r.url()))requests++;});
async function api(path,method='GET',data){const token=(await(await page.request.get(base+'/api/auth/csrf')).json()).token;return page.request.fetch(base+'/api'+path,{method,data,headers:{'X-CSRF-TOKEN':token}});}
try{
const account=JSON.parse(await readFile(new URL('../.local/adaptive-assets/account.json',import.meta.url),'utf8'));assert.equal((await api('/auth/login','POST',{email:account.email,password:account.password})).status(),200);
const prior=JSON.parse(await readFile(new URL('performance-baseline.json',out),'utf8')),id=prior.results.find(r=>r.count===100).projectId,project=await(await api('/projects/'+id)).json(),chair=project.objects.find(b=>b.name.includes('Chair'));assert(chair);
await page.goto(base+'/studio/'+id);await expect(page.locator('.object-row')).toHaveCount(100);await expect(page.locator('.model-status')).not.toContainText('Loading',{timeout:60000});
await page.getByRole('button',{name:'Split View',exact:true}).click();await page.locator(`.scene-branch[data-object-id="${chair.id}"] > .scene-entry > .object-row`).click();await page.getByRole('button',{name:'Rotate mode',exact:true}).click();
const ring=page.getByLabel('Top view rotation handle',{exact:true});await expect(ring).toBeVisible();const bounds=await ring.boundingBox(),angle=page.getByRole('spinbutton',{name:'Rotation Y degrees',exact:true}),before=await angle.inputValue(),requestCount=requests,started=performance.now();
await page.mouse.move(bounds.x+bounds.width-1,bounds.y+bounds.height/2);await page.mouse.down();await page.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height-1,{steps:16});await page.mouse.up();await expect(angle).not.toHaveValue(before);
const gestureAndInspectorMs=performance.now()-started;assert.equal(requests,requestCount,'Rotation reloaded a model');await page.screenshot({path:new URL('dense-100-rotation.png',out).pathname.replace(/^\/(.:)/,'$1'),fullPage:true});
const after=await angle.inputValue();await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(angle).toHaveValue(before);assert.deepEqual(await(await api('/projects/'+id)).json(),project);assert.deepEqual(errors,[]);
const result={status:'PASS',instances:100,nativePointerEvents:16,gestureAndInspectorMs,newModelRequests:requests-requestCount,beforeAngle:Number(before),afterAngle:Number(after),projectId:id,errors,note:'Actual GLB assets, Balanced mode, native mouse rotation in Split View. Includes Playwright and software-rendering overhead; snapshot remains unchanged.'};await writeFile(new URL('rotation-density.json',out),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{await browser.close();}
