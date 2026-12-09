import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
const require=createRequire(new URL('../.local/browser/package.json',import.meta.url));
const {chromium,expect:pwExpect}=require('@playwright/test'),expect=pwExpect.configure({timeout:30000});
const base='http://127.0.0.1:5173',out=new URL('../.local/mixed-validation/',import.meta.url);await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']});
const reopen=process.argv.includes('--reopen'),context=await browser.newContext({viewport:{width:1800,height:1200},...(reopen?{storageState:fileURLToPath(new URL('session.json',out))}:{})}),page=await context.newPage();
const results=[],errors=[];let project,snapshot,computed,organization;
page.on('pageerror',e=>errors.push(e.message));
async function api(path,method='GET',data,p=page,headers={}){const csrf=await(await p.request.get(base+'/api/auth/csrf')).json();return p.request.fetch(base+'/api'+path,{method,data,headers:{'X-CSRF-TOKEN':csrf.token,...headers}});}
async function check(name,fn){await fn();results.push({name,status:'PASS'});console.log('PASS',name);}
const volume=g=>g.type==='BOX'?g.width*g.height*g.depth:g.type==='CYLINDER'?Math.PI*g.radius*g.radius*g.height:Math.abs(g.vertices.reduce((n,p,i)=>{const q=g.vertices[(i+1)%g.vertices.length];return n+p.x*q.z-q.x*p.z;},0))/2*g.height;
const write=p=>({name:p.name,scenario:p.scenario,space:p.space,objects:p.objects,version:p.version});
function object(i,geometry,x,z,locked=false){const size=geometry.type==='BOX'?{width:geometry.width,height:geometry.height,depth:geometry.depth}:geometry.type==='CYLINDER'?{width:2*geometry.radius,height:geometry.height,depth:2*geometry.radius}:{width:Math.max(...geometry.vertices.map(p=>p.x)),height:geometry.height,depth:Math.max(...geometry.vertices.map(p=>p.z))};return {id:randomUUID(),name:['Locked L fixture','Cylinder Alpha','Cylinder Beta','Triangular beam','Recess carton','Packing carton B','Packing carton C'][i],sku:'MIXED-'+i,instanceReference:'REF-00'+i,description:'Individual mixed acceptance notes '+i,geometry,size,appearance:{color:['#328b96','#407ab3','#629ad0','#d99756','#e6b67a','#b986ba','#ba9c68'][i],finish:'MATTE'},weightGrams:1000+i*100,allowedOrientations:['XYZ','ZYX'],stackable:geometry.type==='BOX',fragile:i===6,orientation:'XYZ',position:{x,y:0,z},locked,unplaced:false};}
async function optimize(){const pending=page.waitForResponse(r=>r.url().endsWith('/api/optimizations/previews')&&r.request().method()==='POST');await page.getByRole('button',{name:'Optimize Space',exact:true}).click();const r=await pending;assert.equal(r.status(),200,await r.text());await expect(page.getByRole('region',{name:'Optimization preview'})).toBeVisible();return (await r.json()).proposals[0].result;}
async function get(){const r=await api('/projects/'+project.id);assert.equal(r.status(),200);return r.json();}
try{
 if(reopen){
  const prior=JSON.parse(await readFile(new URL('results.json',out),'utf8'));project=prior.snapshot;snapshot=prior.snapshot;
  await check('Mixed geometry, all individual identities and source definitions survive backend restart',async()=>{assert.deepEqual(await get(),snapshot);await page.goto(base+'/studio/'+project.id);await expect(page.locator('.object-row')).toHaveCount(7);await expect(page.locator('canvas')).toBeVisible();await page.getByRole('button',{name:'Show Object Labels',exact:true}).click();for(const b of snapshot.objects)await expect(page.locator(`[data-label-id="${b.id}"]`)).toContainText(b.instanceReference);});
  await check('Reopened mixed inventory can optimize and cancel again without persistence changes',async()=>{const r=await optimize();assert(r.validation.valid);await page.getByRole('button',{name:'Cancel preview',exact:true}).click();assert.deepEqual(await get(),snapshot);});
 }else{
  await check('Private authenticated realistic mixed project starts with valid scattered placements',async()=>{
   const account={email:`mixed-${Date.now()}@example.test`,displayName:'Mixed geometry acceptance',password:randomUUID()};
   await writeFile(new URL('account.json',out),JSON.stringify(account,null,2),{mode:0o600});
   assert.equal((await api('/auth/register','POST',account)).status(),201);
   organization=(await(await api('/auth/me')).json()).activeOrganizationId;
   const l={type:'EXTRUDED_POLYGON',height:300,closed:true,vertices:[{x:0,z:0},{x:600,z:0},{x:600,z:200},{x:200,z:200},{x:200,z:600},{x:0,z:600}]};
   const objects=[object(0,l,0,0,true),object(1,{type:'CYLINDER',radius:220,height:500,segments:32},1000,500),object(2,{type:'CYLINDER',radius:220,height:400,segments:24},1600,500),object(3,{type:'PRISM',height:300,closed:true,vertices:[{x:0,z:0},{x:800,z:0},{x:0,z:500}]},900,1500),...Array.from({length:3},(_,i)=>object(4+i,{type:'BOX',width:150,height:200,depth:150},900+i*350,2400))];
   const r=await api('/projects','POST',{name:'Milestone 4B.2 mixed acceptance '+Date.now(),scenario:'TRUCK',space:{size:{width:2400,height:1800,depth:3000},maxWeightGrams:100000},objects,version:0});assert.equal(r.status(),201,await r.text());project=await r.json();
   await page.goto(base+'/studio/'+project.id);await expect(page.locator('.object-row')).toHaveCount(7);await page.getByRole('button',{name:'Show Object Labels',exact:true}).click();await page.screenshot({path:fileURLToPath(new URL('before.png',out)),fullPage:true});
  });
  await check('Actual mixed preview places every object, uses geometric volume and preserves the locked L',async()=>{
   computed=await optimize();assert.equal(computed.validation.valid,true);assert.equal(computed.placements.length,7);assert.equal(computed.unplaced.length,0);assert.deepEqual(computed.placements.find(b=>b.locked),project.objects[0]);
   const used=computed.placements.reduce((n,b)=>n+volume(b.geometry),0);assert(Math.abs(used-computed.metrics.usedVolumeMm3)<1e-5);assert(Math.abs(100*used/computed.metrics.availableVolumeMm3-computed.metrics.utilizationPercent)<1e-10);
   assert(computed.placements.some(b=>b.geometry.type==='BOX'&&b.position.x>=200&&b.position.z>=200&&b.position.x+b.size.width<=600&&b.position.z+b.size.depth<=600),'An actual box must use the L recess');
   await expect(page.locator('.comparison')).toContainText('Before:');await expect(page.locator('.comparison')).not.toContainText('invalid');assert.deepEqual(await get(),project);
   for(const b of computed.placements)await expect(page.locator(`[data-label-id="${b.id}"]`)).toContainText(b.instanceReference);
   await page.screenshot({path:fileURLToPath(new URL('preview.png',out)),fullPage:true});
  });
  await check('Cancel restores initial positions and leaves PostgreSQL unchanged',async()=>{await page.getByRole('button',{name:'Cancel preview',exact:true}).click();assert.deepEqual(await get(),project);const next=await optimize();assert.deepEqual(next.placements,computed.placements);});
  await check('Explicit accept saves validated positions and every instance identity',async()=>{
   const pending=page.waitForResponse(r=>r.url().endsWith('/api/projects/'+project.id)&&r.request().method()==='PUT');await page.getByRole('button',{name:'Accept & save arrangement',exact:true}).click();const r=await pending;assert.equal(r.status(),200,await r.text());snapshot=await r.json();
   for(const b of project.objects){const saved=snapshot.objects.find(n=>n.id===b.id);const {position,orientation,unplaced,...identity}=saved;const {position:p,orientation:o,unplaced:u,...original}=b;assert.deepEqual(identity,original);assert.deepEqual(saved,computed.placements.find(n=>n.id===b.id));}
   await expect(page.getByRole('region',{name:'Optimization preview'})).toHaveCount(0);assert.deepEqual(await get(),snapshot);
  });
  await check('Refresh, scene explorer, inspector and floating labels use accepted arrangement',async()=>{
   await page.reload();await expect(page.locator('.object-row')).toHaveCount(7);assert.deepEqual(await get(),snapshot);await page.getByRole('button',{name:'Show Object Labels',exact:true}).click();for(const b of snapshot.objects)await expect(page.locator(`[data-label-id="${b.id}"]`)).toContainText(b.instanceReference);
   const cylinder=snapshot.objects.find(b=>b.geometry.type==='CYLINDER');await page.locator(`.scene-branch[data-object-id="${cylinder.id}"] > .scene-entry > .object-row`).dblclick();await expect(page.getByRole('spinbutton',{name:/^Radius\b/})).toHaveValue('220');await page.screenshot({path:fileURLToPath(new URL('accepted.png',out)),fullPage:true});
   await page.getByRole('button',{name:'Focus Locked L fixture',exact:true}).click();
   await page.locator('.viewport-scene').screenshot({path:fileURLToPath(new URL('recess.png',out))});
  });
  await check('Duplication preserves source geometry and stale acceptance cannot overwrite a newer project',async()=>{
   const duplicate=await api('/projects/'+project.id+'/duplicate','POST');assert.equal(duplicate.status(),201);assert.deepEqual((await duplicate.json()).objects,snapshot.objects);
   assert.equal((await api('/projects/'+project.id,'PUT',write(project))).status(),409);assert.deepEqual(await get(),snapshot);
  });
  await check('VIEWER cannot optimize or accept; foreign organizations cannot access the arrangement',async()=>{
   const viewer=await browser.newPage(),email=`mixed-viewer-${Date.now()}@example.test`;assert.equal((await api('/auth/register','POST',{email,displayName:'Mixed viewer',password:randomUUID()},viewer)).status(),201);const foreign=(await(await api('/auth/me','GET',undefined,viewer)).json()).activeOrganizationId;
   assert.equal((await api('/projects/'+project.id,'GET',undefined,viewer)).status(),404);
   assert.equal((await api('/organizations/current/members','POST',{email,role:'VIEWER'})).status(),201);assert.equal((await api('/organizations/'+organization+'/select','POST',undefined,viewer)).status(),204);
   assert.equal((await api('/optimizations/preview','POST',{scenario:snapshot.scenario,space:snapshot.space,objects:snapshot.objects},viewer)).status(),403);assert.equal((await api('/projects/'+project.id,'PUT',write(snapshot),viewer)).status(),403);
   await viewer.goto(base+'/studio/'+project.id);await expect(viewer.getByRole('button',{name:'Optimize Space',exact:true})).toBeDisabled();await expect(viewer.getByRole('button',{name:'Save project',exact:true})).toBeDisabled();assert.equal((await api('/projects/'+project.id,'GET',undefined,page,{'X-Organization-ID':foreign})).status(),403);await viewer.close();
  });
  await context.storageState({path:fileURLToPath(new URL('session.json',out))});
 }
 await check('No unhandled browser errors',async()=>assert.deepEqual(errors,[]));
}catch(e){console.error(e);results.push({name:e.message,status:'FAIL'});await page.screenshot({path:fileURLToPath(new URL('failure.png',out)),fullPage:true});process.exitCode=1;}
finally{await writeFile(new URL(reopen?'restart-results.json':'results.json',out),JSON.stringify({runAt:new Date().toISOString(),results,organization,projectId:project?.id,initial:project,snapshot,computed,errors},null,2));await browser.close();console.log(`${results.filter(r=>r.status==='PASS').length} PASS / ${results.filter(r=>r.status==='FAIL').length} FAIL`);}
