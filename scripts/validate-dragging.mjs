import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {PerspectiveCamera,Vector3} from '../frontend/node_modules/three/build/three.module.js';
const require=createRequire(new URL('../.local/browser/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),base='http://127.0.0.1:5173';
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const output=new URL('../.local/drag-validation/',import.meta.url);await mkdir(output,{recursive:true});
async function api(path,method='GET',data){const csrf=await(await page.request.get(base+'/api/auth/csrf')).json();return page.request.fetch(base+'/api'+path,{method,data,headers:{'X-CSRF-TOKEN':csrf.token}});}
const box={id:randomUUID(),name:'Mouse drag carton',sku:'DRAG',size:{width:400,height:400,depth:400},weightGrams:1000,allowedOrientations:['XYZ'],stackable:true,fragile:false,position:{x:500,y:0,z:500},orientation:'XYZ',locked:false,unplaced:false};
const checks=[];
try{
 assert.equal((await api('/auth/register','POST',{email:`drag-${Date.now()}@example.test`,displayName:'Drag validation',password:randomUUID()})).status(),201);
 const created=await api('/projects','POST',{name:'Mouse drag validation',scenario:'TRUCK',space:{size:{width:3000,height:2000,depth:3000},maxWeightGrams:100000},objects:[box],version:0});assert.equal(created.status(),201);const project=await created.json();
 await page.goto(base+'/studio/'+project.id);await expect(page.locator('canvas')).toBeVisible();if(process.argv.includes('--labels'))await page.getByRole('button',{name:'Show Object Labels',exact:true}).click();
 const field=axis=>page.getByRole('spinbutton',{name:new RegExp('^'+axis+'\\b')});
 async function projection(){const b=await page.locator('canvas').boundingBox();const camera=new PerspectiveCamera(42,b.width/b.height,.01,100);camera.position.set(4.2,3.3,4.8);camera.lookAt(1.5,1,1.5);camera.updateMatrixWorld();return {camera,screen:p=>{const q=p.clone().project(camera);return {x:b.x+(q.x+1)*b.width/2,y:b.y+(1-q.y)*b.height/2};}};}
 // Real viewport click selects the mesh, not an injected editor-state change.
 await page.waitForTimeout(1200);let {screen}=await projection();let center=new Vector3(.7,.2,.7);let p=screen(center);await page.mouse.click(p.x,p.y);await expect(field('X')).toHaveValue('500');checks.push('Viewport click selects object');
 async function dragX(cancel=false){await page.waitForTimeout(350);const {camera,screen}=await projection();const x=Number(await field('X').inputValue())/1000;center=new Vector3(x+.2,.2,.7);const scale=center.distanceTo(camera.position)*Math.min(1.9*Math.tan(Math.PI*42/360),7)*1.15/7;const start=screen(center.clone().add(new Vector3(scale*.85,0,0)));const end=screen(center.clone().add(new Vector3(scale*.85+.3,0,0)));await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(end.x,end.y,{steps:12});const during=Number(await field('X').inputValue());if(cancel){await page.keyboard.press('Escape');await page.mouse.move(end.x+10,end.y);}await page.mouse.up();return cancel?Number(await field('X').inputValue()):during;}
 const moved=await dragX();assert(moved>650&&moved<950,`X handle did not move: ${moved}`);await expect(field('Y')).toHaveValue('0');await expect(field('Z')).toHaveValue('500');checks.push('Visible X handle mouse drag updates numeric position before release; camera does not orbit');if(process.argv.includes('--labels')){await expect(page.locator('[data-label-id="'+box.id+'"]')).toBeVisible();checks.push('Visible labels do not intercept real mouse dragging');}
 const cancelled=await dragX(true);assert.equal(cancelled,moved);checks.push('Escape cancels an active XYZ gesture and further held-pointer motion cannot commit it');await page.getByRole('button',{name:'Toggle move controls',exact:true}).click();
 await page.getByRole('button',{name:'Edit space configuration',exact:true}).click();await page.locator('.object-row').filter({hasText:'Mouse drag carton'}).click();const movedAgain=await dragX();assert(movedAgain>moved);checks.push('Objects list selection attaches working gizmo');
 await page.getByLabel('Lock object position').check();const locked=await field('X').inputValue();await dragX();await expect(field('X')).toHaveValue(locked);await expect(field('X')).toBeDisabled();checks.push('Locked box cannot be dragged');await page.getByLabel('Lock object position').uncheck();
 await field('Y').fill('50');await expect(page.getByRole('button',{name:'Save project',exact:true})).toBeDisabled();await field('Y').fill('0');await field('X').fill('2900');await expect(page.getByRole('button',{name:'Save project',exact:true})).toBeDisabled();await field('X').fill(String(movedAgain));checks.push('Stacking and boundary validation still block invalid save');
 const savedResponse=page.waitForResponse(r=>r.url().endsWith('/projects/'+project.id)&&r.request().method()==='PUT');await page.getByRole('button',{name:'Save project',exact:true}).click();assert.equal((await savedResponse).status(),200);await page.reload();await page.locator('.object-row').filter({hasText:'Mouse drag carton'}).click();await expect(field('X')).toHaveValue(String(movedAgain));const persisted=await(await api('/projects/'+project.id)).json();assert.equal(persisted.objects[0].position.x,movedAgain);checks.push('Dragged position saved to PostgreSQL and survives browser refresh');
 await page.screenshot({path:new URL('dragged.png',output).pathname.replace(/^\/(\w:)/,'$1'),fullPage:true});const ownerOrg=(await(await api('/auth/me')).json()).activeOrganizationId;
 const viewer=await browser.newPage({viewport:{width:1600,height:1000}});viewer.on('pageerror',e=>errors.push(e.message));
 async function viewerApi(path,method='GET',data){const token=(await(await viewer.request.get(base+'/api/auth/csrf')).json()).token;return viewer.request.fetch(base+'/api'+path,{method,data,headers:{'X-CSRF-TOKEN':token}});}
 const email=`drag-viewer-${Date.now()}@example.test`;assert.equal((await viewerApi('/auth/register','POST',{email,displayName:'Drag viewer',password:randomUUID()})).status(),201);
 assert.equal((await api('/organizations/current/members','POST',{email,role:'VIEWER'})).status(),201);
 assert.equal((await viewerApi('/organizations/'+ownerOrg+'/select','POST')).status(),204);
 await viewer.goto(base+'/studio/'+project.id);await viewer.locator('.object-row').filter({hasText:'Mouse drag carton'}).click();await expect(viewer.getByRole('button',{name:'Toggle move controls'})).toBeDisabled();await expect(viewer.getByRole('spinbutton',{name:/^X\b/})).toBeDisabled();await expect(viewer.getByRole('button',{name:'Save project',exact:true})).toBeDisabled();
 assert.equal((await viewerApi('/projects/'+project.id,'PUT',{name:persisted.name,scenario:persisted.scenario,space:persisted.space,objects:persisted.objects,version:persisted.version})).status(),403);checks.push('Viewer selection remains read-only and server rejects writes');await viewer.close();
 assert.deepEqual(errors,[]);checks.push('No browser errors');console.log(checks);await writeFile(new URL('results.json',output),JSON.stringify({checks,position:persisted.objects[0].position,errors},null,2));
}catch(error){await page.screenshot({path:new URL('failure.png',output).pathname.replace(/^\/(\w:)/,'$1'),fullPage:true});throw error;}finally{await browser.close();}
