import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
const require=createRequire(new URL('../.local/browser/package.json',import.meta.url));
const {chromium,expect:pwExpect}=require('@playwright/test'),expect=pwExpect.configure({timeout:20000});
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1700,height:1100}}),base='http://127.0.0.1:5173',output=new URL('../.local/scene-validation/',import.meta.url);await mkdir(output,{recursive:true});
const results=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
async function check(name,fn){await fn();results.push({name,status:'PASS'});console.log('PASS',name);}
async function api(path,method='GET',data,p=page){const token=(await(await p.request.get(base+'/api/auth/csrf')).json()).token;return p.request.fetch(base+'/api'+path,{method,data,headers:{'X-CSRF-TOKEN':token}});}
const field=name=>page.getByRole('spinbutton',{name:new RegExp('^'+name+'\\b')});
const entry=name=>page.locator('.object-row').filter({has:page.getByText(name,{exact:true})});
const make=(name,position,size={width:300,height:200,depth:300},extra={})=>({id:randomUUID(),name,sku:name.toUpperCase(),size,position,weightGrams:1000,allowedOrientations:['XYZ','YXZ'],orientation:'XYZ',stackable:true,fragile:false,locked:false,unplaced:false,...extra});
const boxes=[make('Foundation',{x:0,y:0,z:0},{width:1000,height:200,depth:1000}),make('Middle carton',{x:100,y:200,z:100}),make('Upper carton',{x:100,y:400,z:100}),make('Fragile instrument',{x:1500,y:0,z:500},undefined,{fragile:true,stackable:false}),make('Locked crate',{x:2200,y:0,z:500},undefined,{locked:true}),make('Reserve carton',{x:0,y:0,z:0},{width:4000,height:200,depth:300},{unplaced:true})];
let id,org;
try{
 await check('Authenticated private project contains complete inventory including unplaced objects',async()=>{
  assert.equal((await api('/auth/register','POST',{email:`scene-${Date.now()}@example.test`,displayName:'Scene acceptance',password:randomUUID()})).status(),201);org=(await(await api('/auth/me')).json()).activeOrganizationId;
  const response=await api('/projects','POST',{name:'Scene Explorer acceptance',scenario:'TRUCK',space:{size:{width:3000,height:2000,depth:3000},maxWeightGrams:100000},objects:boxes,version:0});assert.equal(response.status(),201);id=(await response.json()).id;
  await page.goto(base+'/studio/'+id);await expect(page.locator('.object-row')).toHaveCount(6);await expect(page.getByRole('region',{name:'Scene Explorer'})).toContainText('6 total · 5 placed');await expect(entry('Reserve carton')).toContainText('Unplaced');await expect(entry('Locked crate')).toContainText('Locked');await expect(entry('Fragile instrument')).toContainText('Fragile');
 });
 await check('Search, placement filters and explorer collapse operate on actual inventory',async()=>{
  await page.getByLabel('Search objects').fill('MIDDLE');await expect(page.locator('.object-row')).toHaveCount(1);await expect(entry('Middle carton')).toBeVisible();await page.getByLabel('Search objects').fill('');
  await page.getByLabel('Filter objects').selectOption('unplaced');await expect(page.locator('.object-row')).toHaveCount(1);await entry('Reserve carton').dblclick();await expect(page.getByRole('region',{name:'Detailed object inspector'})).toContainText('Unplaced');await page.getByLabel('Filter objects').selectOption('all');
  await page.getByRole('button',{name:/Scene Explorer/}).click();await expect(page.getByLabel('Search objects')).toHaveCount(0);await page.getByRole('button',{name:/Scene Explorer/}).click();
 });
 await check('Double-click explorer opens accurate shape inspector with actual support relationships',async()=>{
  await entry('Middle carton').dblclick();await expect(entry('Middle carton')).toHaveAttribute('aria-pressed','true');const inspector=page.getByRole('region',{name:'Detailed object inspector'});await expect(inspector).toContainText('Rectangular box');await expect(inspector).toContainText(/0[.,]018 m³/);await expect(inspector).toContainText('Foundation');await expect(inspector).toContainText('Upper carton');await expect(field('Width')).toHaveValue('300');await expect(field('Object weight')).toHaveValue('1000');await expect(page.getByLabel('SKU / reference')).toHaveValue('MIDDLE CARTON');
 });
 await check('Actual hierarchy expands/collapses and recomputes when geometry moves',async()=>{
  await page.getByLabel('Stacking hierarchy').check();await expect(page.locator(`[data-object-id="${boxes[0].id}"] [data-object-id="${boxes[1].id}"] [data-object-id="${boxes[2].id}"]`)).toHaveCount(1);
  await page.getByRole('button',{name:'Collapse Foundation',exact:true}).click();await expect(entry('Middle carton')).toHaveCount(0);await page.getByRole('button',{name:'Expand Foundation',exact:true}).click();
  await field('X').fill('1800');await expect(entry('Middle carton')).toContainText('Unsupported');await expect(entry('Upper carton')).toContainText('Unsupported');await expect(page.getByRole('button',{name:'Save project',exact:true})).toBeDisabled();await field('X').fill('100');await expect(entry('Middle carton')).toContainText('Stacked');
 });
 await check('Dimension editing and fragile/stackable flags trigger real validation',async()=>{
  await field('Width').fill('1200');await expect(page.getByRole('region',{name:'Detailed object inspector'})).toContainText('Object geometry invalid');await expect(page.getByRole('button',{name:'Save project',exact:true})).toBeDisabled();await field('Width').fill('350');
  await page.getByLabel('Fragile',{exact:true}).check();await expect(entry('Middle carton')).toContainText('Unsupported');await page.getByLabel('Fragile',{exact:true}).uncheck();await page.getByLabel('Stackable',{exact:true}).uncheck();await expect(entry('Upper carton')).toContainText('Unsupported');await page.getByLabel('Stackable',{exact:true}).check();await page.getByLabel('Allow YXZ').uncheck();await expect(page.getByLabel('Orientation')).toHaveCount(1);
 });
 await check('Locked placement disables numeric dimensions and transform editing; unlock restores editing',async()=>{
  await page.getByLabel('Lock object position').check();await expect(field('X')).toBeDisabled();await expect(field('Width')).toBeDisabled();await expect(page.getByRole('button',{name:'Toggle move controls'})).toBeDisabled();await page.getByLabel('Lock object position').uncheck();await expect(field('X')).toBeEnabled();
 });
 await check('Visibility changes the rendered scene without removing data or bypassing validation',async()=>{
  const before=await page.locator('canvas').screenshot();await page.getByRole('button',{name:'Hide Foundation',exact:true}).click();await expect(entry('Foundation')).toContainText('Hidden');await expect(page.locator('.object-row')).toHaveCount(6);await page.waitForTimeout(150);assert.notDeepEqual(await page.locator('canvas').screenshot(),before);
  await expect(page.getByRole('button',{name:'Save project',exact:true})).toBeEnabled();await field('Y').fill('201');await expect(page.getByRole('button',{name:'Save project',exact:true})).toBeDisabled();await field('Y').fill('200');await page.getByRole('button',{name:'Show Foundation',exact:true}).click();
 });
 await check('Edited dimensions, weight, SKU and orientations save with stable IDs and reopen from PostgreSQL',async()=>{
  await field('Object weight').fill('1250');await page.getByLabel('SKU / reference').fill('MIDDLE-UPDATED');const saved=page.waitForResponse(r=>r.url().endsWith('/projects/'+id)&&r.request().method()==='PUT');await page.getByRole('button',{name:'Save project',exact:true}).click();assert.equal((await saved).status(),200);await page.reload();await entry('Middle carton').dblclick();await expect(field('Width')).toHaveValue('350');await expect(field('Object weight')).toHaveValue('1250');await expect(page.getByLabel('SKU / reference')).toHaveValue('MIDDLE-UPDATED');
  const stored=await(await api('/projects/'+id)).json();assert.deepEqual(stored.objects.map(b=>b.id),boxes.map(b=>b.id));assert.deepEqual(stored.objects[1].allowedOrientations,['XYZ']);assert.equal(stored.objects.length,6);
 });
 await check('Focus frames selected geometry; actual viewport double-click synchronizes explorer and inspector',async()=>{
  await page.getByRole('button',{name:'Close detailed inspector',exact:true}).click();await page.getByLabel('Stacking hierarchy').uncheck();await page.getByRole('button',{name:'Toggle move controls'}).click();const before=await page.locator('canvas').screenshot();await page.getByRole('button',{name:'Focus Fragile instrument',exact:true}).click();await page.waitForTimeout(350);assert.notDeepEqual(await page.locator('canvas').screenshot(),before);await expect(entry('Fragile instrument')).toHaveAttribute('aria-pressed','true');const bounds=await page.locator('canvas').boundingBox();await page.mouse.dblclick(bounds.x+bounds.width/2,bounds.y+bounds.height/2);await expect(page.getByRole('region',{name:'Detailed object inspector'})).toBeVisible();await expect(page.getByLabel('Object name',{exact:true})).toHaveValue('Fragile instrument');await expect(page.getByLabel('Fragile',{exact:true})).toBeChecked();
  await page.getByRole('button',{name:'Reset camera'}).click();await entry('Middle carton').dblclick();await page.getByLabel('Stacking hierarchy').check();await page.screenshot({path:fileURLToPath(new URL('scene-inspector.png',output)),fullPage:true});
 });
 await check('Viewer may inspect and hide objects but cannot edit properties or save',async()=>{
  const viewer=await browser.newPage({viewport:{width:1700,height:1100}});viewer.on('pageerror',e=>errors.push(e.message));const email=`scene-viewer-${Date.now()}@example.test`;assert.equal((await api('/auth/register','POST',{email,displayName:'Scene viewer',password:randomUUID()},viewer)).status(),201);assert.equal((await api('/organizations/current/members','POST',{email,role:'VIEWER'})).status(),201);assert.equal((await api('/organizations/'+org+'/select','POST',undefined,viewer)).status(),204);await viewer.goto(base+'/studio/'+id);await viewer.locator('.object-row').filter({hasText:'Middle carton'}).dblclick();await expect(viewer.getByRole('spinbutton',{name:/^Width\b/})).toBeDisabled();await expect(viewer.getByLabel('SKU / reference')).toBeDisabled();await expect(viewer.getByLabel('Fragile',{exact:true})).toBeDisabled();await expect(viewer.getByRole('button',{name:'Save project',exact:true})).toBeDisabled();await viewer.getByRole('button',{name:'Hide Foundation',exact:true}).click();await viewer.close();
 });
 await check('Organization switching clears selection, inspector and private inventory',async()=>{
  const result=await api('/organizations','POST',{name:'Scene empty organization'});assert.equal(result.status(),201);const other=await result.json();await api('/organizations/'+org+'/select','POST');await page.reload();await entry('Middle carton').dblclick();page.once('dialog',dialog=>dialog.accept());await page.getByLabel('Active organization').selectOption(other.id);await expect(page.getByRole('heading',{name:'Your workspace, in perspective.'})).toBeVisible();await page.getByRole('link',{name:'Projects',exact:true}).click();await expect(page.getByText('Scene Explorer acceptance',{exact:true})).toHaveCount(0);await page.getByLabel('Active organization').selectOption(org);await page.goto(base+'/studio/'+id);await expect(page.locator('.object-row')).toHaveCount(6);await expect(page.locator('.object-row[aria-pressed=true]')).toHaveCount(0);await expect(page.getByRole('region',{name:'Detailed object inspector'})).toHaveCount(0);
 });
 assert.deepEqual(errors,[]);results.push({name:'No browser errors',status:'PASS'});await writeFile(new URL('results.json',output),JSON.stringify({results,errors,projectId:id},null,2));
}catch(error){await page.screenshot({path:fileURLToPath(new URL('failure.png',output)),fullPage:true});await writeFile(new URL('results.json',output),JSON.stringify({results,errors,failure:error.message},null,2));throw error;}finally{await browser.close();}
