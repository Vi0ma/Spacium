import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const require=createRequire(new URL('../.local/browser/package.json',import.meta.url));
const {chromium,expect:playwrightExpect}=require('@playwright/test');
const expect=playwrightExpect.configure({timeout:20000});
const base=process.env.BASE_URL ?? 'http://127.0.0.1:15117';
const evidence=new URL('../.local/p1.1/frontend-evidence/',import.meta.url);
const artifact=name=>fileURLToPath(new URL(name,evidence));
const scenarioFixture=JSON.parse(await readFile(new URL('../samples/optimization/previews-three-input.json',import.meta.url),'utf8'));
await mkdir(evidence,{recursive:true});
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL??'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const diagnostics={scenarios:[],console:[],network:[],checks:[],screenshots:[]};
const tracking=[];

async function pageFor(role) {
  const page=await browser.newPage({viewport:{width:1500,height:1050}});
  tracking.push(page);
  page.on('pageerror',e=>diagnostics.console.push({role,type:'pageerror',text:e.message}));
  page.on('console',message=>{
    if(['warning','error'].includes(message.type())) diagnostics.console.push({role,type:message.type(),text:message.text()});
  });
  page.on('requestfailed',r=>diagnostics.network.push({role,url:new URL(r.url()).pathname,method:r.method(),error:r.failure()?.errorText}));
  page.on('response',r=>{
    if(r.status()>=400) diagnostics.network.push({role,url:new URL(r.url()).pathname,method:r.request().method(),status:r.status()});
  });
  return page;
}

async function json(response,status=200) {
  assert.equal(response.status(),status,await response.text());
  return response.json();
}
async function api(page,path,method='GET',data,extra={}) {
  const headers={};
  if(method!=='GET') headers['X-CSRF-TOKEN']=(await json(await page.request.get(base+'/api/auth/csrf'))).token;
  return page.request.fetch(base+'/api'+path,{method,headers,data,...extra});
}
async function register(page) {
  const email=`p11-${randomUUID()}@example.test`;
  const session=await json(await api(page,'/auth/register','POST',{email,displayName:'P1.1 validation',password:randomUUID()}),201);
  return {email,organizationId:session.activeOrganizationId};
}
const button=(page,name)=>page.getByRole('button',{name,exact:true});
const panel=page=>page.getByRole('region',{name:'Optimization preview'});
const selector=page=>panel(page).getByLabel('Arrangement proposal');
const shape=(page,id)=>page.locator(`[data-top-object-id="${id}"] polygon`);
const write=({name,scenario,space,objects,version})=>({name,scenario,space,objects,version});
async function capture(page,name) {
  await page.screenshot({path:artifact(name),animations:'disabled',fullPage:true});
  diagnostics.screenshots.push(name);
}
async function create(page,scenario,space,objects) {
  return json(await api(page,'/projects','POST',{name:`P1.1 ${scenario}`,scenario,space,objects,version:0}),201);
}
async function open(page,project) {
  await page.goto(base+'/studio/'+project.id);
  await expect(page.getByLabel('Project name',{exact:true})).toHaveValue(project.name);
}
async function optimize(page,project,expected) {
  const received=page.waitForResponse(r=>r.url().endsWith('/api/optimizations/previews')&&r.request().method()==='POST');
  const started=performance.now();
  await button(page,'Optimize Space').click();
  const response=await received, data=await json(response);
  await expect(panel(page)).toBeVisible();
  assert.equal(data.requestedProposals,3);
  if(expected!==undefined) assert.equal(data.returnedProposals,expected,project.scenario);
  assert.equal(data.proposals.length,data.returnedProposals);
  assert.ok(data.proposals.every(entry=>entry.result.validation.valid));
  diagnostics.scenarios.push({scenario:project.scenario,returned:data.returnedProposals,elapsedMs:performance.now()-started,
    engineMs:data.proposals.map(p=>p.result.executionTimeMs),search:data.search});
  return data;
}
function saveResponse(page,project) {
  return page.waitForResponse(r=>r.url().endsWith('/api/projects/'+project.id)&&r.request().method()==='PUT');
}
async function holdPreviewResponse(page) {
  const captured=Promise.withResolvers(), release=Promise.withResolvers(), completed=Promise.withResolvers();
  await page.route('**/api/optimizations/previews',async route=>{
    try {
      const response=await route.fetch();
      captured.resolve(response.status());
      await release.promise;
      await route.fulfill({response});
      completed.resolve();
    } catch(error) {
      captured.reject(error);
      completed.reject(error);
    }
  },{times:1});
  await button(page,'Optimize Space').click();
  assert.equal(await captured.promise,200);
  await expect(button(page,'Optimizing…')).toBeVisible();
  return async()=>{release.resolve();await completed.promise;};
}

try {
  const page=await pageFor('owner');
  const owner=await register(page);
  const truck=await create(page,'TRUCK',scenarioFixture.space,scenarioFixture.objects.map(box=>({...box,unplaced:true})));
  await open(page,truck);
  const title=page.getByLabel('Project name',{exact:true});
  await title.fill('P1.1 unsaved working title');
  await expect(button(page,'Undo')).toBeEnabled();
  const initial=await optimize(page,truck,3);
  await expect(selector(page)).toHaveValue('proposal-1');
  await expect(selector(page).locator('option')).toHaveCount(3);
  await button(page,'2D Top View').click();
  await expect(page.getByRole('img',{name:'Top view spatial editor'})).toBeVisible();
  const polygons=[];
  const placements=initial.proposals[0].result.placements;
  for(const [index,proposal] of initial.proposals.entries()) {
    await selector(page).selectOption(proposal.id);
    polygons.push(await Promise.all(placements.map(box=>shape(page,box.id).getAttribute('points'))));
    await capture(page,`truck-proposal-${index+1}-2d.png`);
  }
  assert.equal(new Set(polygons.map(points=>JSON.stringify(points))).size,3);
  assert.deepEqual(await json(await api(page,'/projects/'+truck.id)),truck);
  await button(page,'3D Perspective').click();
  await expect(page.locator('canvas')).toBeVisible();
  assert.equal(await page.locator('canvas').evaluate(canvas=>!!canvas.getContext('webgl2')),true);
  await capture(page,'truck-proposal-3-webgl.png');
  await button(page,'Cancel preview').click();
  await expect(title).toHaveValue('P1.1 unsaved working title');
  await expect(page.locator('.object-row.unplaced')).toHaveCount(3);
  await button(page,'Undo').click();
  await expect(title).toHaveValue(truck.name);
  await button(page,'Redo').click();
  await expect(title).toHaveValue('P1.1 unsaved working title');
  diagnostics.checks.push('Three distinct SVG renders, default reference, real WebGL2, cancel keeps draft and Undo/Redo');

  const acceptedPreview=await optimize(page,truck,3);
  await selector(page).selectOption('proposal-3');
  const save=saveResponse(page,truck);
  await button(page,'Accept & save arrangement').click();
  const packed=await json(await save);
  const selected=acceptedPreview.proposals[2].result;
  assert.equal(packed.version,truck.version+1);
  assert.equal(packed.name,'P1.1 unsaved working title');
  for(const box of packed.objects) assert.deepEqual(box,selected.placements.find(item=>item.id===box.id));
  await open(page,packed);
  await expect(page.locator('.object-row.unplaced')).toHaveCount(0);
  assert.deepEqual(await json(await api(page,'/projects/'+packed.id)),packed);
  diagnostics.checks.push('Only the selected proposal is saved and reopened with the updated version');

  const pallet=await create(page,'PALLET',{size:{width:40,height:40,depth:40},maxWeightGrams:1000},
    [{...scenarioFixture.objects[0],geometry:{type:'BOX',width:40,height:40,depth:40},size:{width:40,height:40,depth:40}}]);
  await open(page,pallet);
  await optimize(page,pallet,1);
  await expect(selector(page)).toHaveCount(0);
  await expect(panel(page).getByText('1 proposal found out of 3 requested.')).toBeVisible();
  await capture(page,'pallet-single-proposal.png');
  await button(page,'Cancel preview').click();

  const container=await create(page,'CONTAINER',scenarioFixture.space,[{...scenarioFixture.objects[0],allowedOrientations:['XYZ','ZYX']}]);
  await open(page,container);
  await optimize(page,container,2);
  await expect(selector(page).locator('option')).toHaveCount(2);
  await selector(page).selectOption('proposal-2');
  await capture(page,'container-two-proposals.png');
  const competitor=await json(await api(page,'/projects/'+container.id,'PUT',{...write(container),name:'Concurrent update'}));
  const conflict=saveResponse(page,container);
  await button(page,'Accept & save arrangement').click();
  await json(await conflict,409);
  await expect(page.getByRole('alert')).toContainText('changed elsewhere');
  await expect(selector(page)).toHaveValue('proposal-2');
  assert.deepEqual(await json(await api(page,'/projects/'+container.id)),competitor);
  await capture(page,'container-version-conflict.png');
  await button(page,'Cancel preview').click();
  await open(page,competitor);

  await page.route('**/api/optimizations/previews',route=>route.abort('failed'),{times:1});
  await button(page,'Optimize Space').click();
  await expect(page.getByRole('alert')).toContainText('Unable to complete request');
  await optimize(page,competitor,2);
  await selector(page).selectOption('proposal-2');
  await page.route(`**/api/projects/${container.id}`,async route=>{
    assert.equal(route.request().method(),'PUT');
    const invalid=route.request().postDataJSON();
    invalid.objects[0].position.x=999999;
    await route.continue({postData:JSON.stringify(invalid)});
  },{times:1});
  const validation=saveResponse(page,container);
  await button(page,'Accept & save arrangement').click();
  await json(await validation,422);
  await expect(page.getByRole('alert')).toContainText('outside the space');
  await expect(selector(page)).toHaveValue('proposal-2');
  assert.deepEqual(await json(await api(page,'/projects/'+container.id)),competitor);
  await capture(page,'container-save-validation.png');
  await button(page,'Cancel preview').click();
  diagnostics.checks.push('Single and double collections, real 409, server 422 for a deliberately invalid PUT, simulated network error and retry');

  const bundled=new URL('../backend/assets/bundled/',import.meta.url);
  const manifest=JSON.parse(await readFile(new URL('manifest.json',bundled),'utf8'));
  const size={width:240,height:220,depth:180};
  const proxy={type:'BOX',...size};
  const model=await json(await api(page,'/furniture','POST',undefined,{multipart:{
    file:{name:'validation.glb',mimeType:'model/gltf-binary',buffer:await readFile(new URL(manifest[0].modelFile,bundled))},
    template:{name:'template.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({
      name:'Imported validation furniture',category:'Beds',description:'Yaw fixture',dimensions:size,proxy,weightGrams:500,
    }))},
  }}),201);
  const furniture={...scenarioFixture.objects[0],id:randomUUID(),name:'Imported bed',size,geometry:proxy,
    furniture:{assetId:model.id,dimensions:size},rotationYDegrees:37.5,orientation:'ZYX',allowedOrientations:['XYZ','ZYX'],
    stackable:false,locked:true,position:{x:350,y:0,z:300},instanceReference:'FURN-37'};
  const cylinder={...scenarioFixture.objects[1],id:randomUUID(),stackable:false,unplaced:true,size:{width:100,height:100,depth:100},
    geometry:{type:'CYLINDER',radius:50,height:100,segments:16}};
  const vertices=coordinates=>coordinates.map(([x,z])=>({x,z}));
  const customSpace={size:{width:1400,height:600,depth:1000},maxWeightGrams:3000,definition:{
    version:1,name:'Concave validation room',description:'',wallThickness:10,
    footprint:vertices([[0,0],[1400,0],[1400,600],[900,600],[900,1000],[0,1000]]),
    obstacles:[{id:randomUUID(),name:'Column',description:'',type:'RECTANGULAR_COLUMN',geometry:{type:'BOX',width:80,height:300,depth:80},
      position:{x:100,y:0,z:200},orientation:'XYZ',locked:true}],
    zones:[{id:randomUUID(),name:'Keep clear',description:'',type:'NO_PLACEMENT',color:'#334455',
      footprint:vertices([[0,0],[80,0],[80,80],[0,80]])}],
  }};
  const custom=await create(page,'CUSTOM',customSpace,[furniture,cylinder]);
  await open(page,custom);
  const customPreview=await optimize(page,custom);
  for(const proposal of customPreview.proposals) {
    const placed=proposal.result.placements.find(box=>box.id===furniture.id);
    assert.deepEqual(placed,custom.objects[0]);
    assert.equal(placed.rotationYDegrees,37.5);
    assert.equal(placed.orientation,'ZYX');
  }
  await button(page,'Split View').click();
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.locator('[data-space-floor]')).toBeVisible();
  await expect(page.locator('[data-space-obstacle]')).toBeVisible();
  await expect(page.locator('[data-space-zone]')).toBeVisible();
  await expect(page.locator(`[data-top-object-id="${furniture.id}"]`)).toBeVisible();
  await expect(page.locator('.model-status')).not.toContainText('Loading');
  await expect(page.locator('.model-status')).not.toHaveClass(/error/);
  await capture(page,'custom-locked-imported-yaw-split.png');
  await button(page,'Cancel preview').click();
  diagnostics.checks.push('Concave CUSTOM has an obstacle, forbidden zone, cylinder and genuinely imported GLB with preserved locked manual yaw');

  await open(page,pallet);
  const releaseProject=await holdPreviewResponse(page);
  try {
    await page.getByRole('link',{name:'Projects',exact:true}).click();
    await button(page,'Discard & leave').click();
    await page.getByRole('link',{name:packed.name,exact:true}).click();
    await expect(page.getByLabel('Project name')).toHaveValue(packed.name);
  } finally { await releaseProject(); }
  await expect(panel(page)).toHaveCount(0);

  const another=await json(await api(page,'/organizations','POST',{name:'Other isolated P1.1 workspace'}),201);
  assert.equal((await api(page,`/organizations/${owner.organizationId}/select`,'POST')).status(),204);
  await open(page,pallet);
  const releaseOrganization=await holdPreviewResponse(page);
  try {
    page.once('dialog',dialog=>dialog.accept());
    await page.getByLabel('Active organization',{exact:true}).selectOption(another.id);
    await expect(page).toHaveURL(base+'/');
    await expect(page.getByLabel('Active organization',{exact:true})).toHaveValue(another.id);
  } finally { await releaseOrganization(); }
  await expect(panel(page)).toHaveCount(0);
  await page.getByLabel('Active organization',{exact:true}).selectOption(owner.organizationId);
  await expect(page.getByLabel('Active organization',{exact:true})).toHaveValue(owner.organizationId);
  assert.deepEqual(diagnostics.network.filter(entry=>entry.role==='owner'&&entry.method==='GET'&&
    entry.status===404&&entry.url.startsWith('/api/projects/')),[]);
  diagnostics.checks.push('Real late responses are discarded on project navigation and organization change');

  const limitSize={width:40,height:40,depth:40};
  const limitInventory=Array.from({length:500},()=>({
    ...scenarioFixture.objects[0],id:randomUUID(),size:limitSize,geometry:{type:'BOX',...limitSize},unplaced:true,
  }));
  const atLimit=await create(page,'PALLET',{size:{width:20000,height:40,depth:40},maxWeightGrams:50000},limitInventory);
  await open(page,atLimit);
  await button(page,'2D Top View').click();
  const exhausted=await optimize(page,atLimit,1);
  assert.equal(exhausted.proposals[0].result.metrics.placedCount,500);
  assert.equal(exhausted.search.alternativeBudgetExhausted,true);
  assert.equal(exhausted.search.alternativeContactOperations,exhausted.search.maxAlternativeContactOperations);
  await expect(panel(page).getByText('The search budget for alternatives was reached.',{exact:false})).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await capture(page,'pallet-contact-budget.png');
  await button(page,'Cancel preview').click();
  diagnostics.checks.push('The real 500-instance contact cap is shown as a search status and the valid reference remains available');

  const viewer=await pageFor('viewer');
  const guest=await register(viewer);
  assert.equal((await api(viewer,'/projects/'+custom.id)).status(),404);
  assert.equal((await api(page,'/organizations/current/members','POST',{email:guest.email,role:'VIEWER'})).status(),201);
  assert.equal((await api(viewer,`/organizations/${owner.organizationId}/select`,'POST')).status(),204);
  await open(viewer,custom);
  await expect(button(viewer,'Optimize Space')).toBeDisabled();
  await expect(button(viewer,'Save project')).toBeDisabled();
  assert.equal((await api(viewer,'/optimizations/previews','POST',{scenario:custom.scenario,space:custom.space,objects:custom.objects})).status(),403);
  await capture(viewer,'viewer-read-only.png');
  diagnostics.checks.push('The isolated organization and VIEWER guard both UI and HTTP');
  assert.equal(diagnostics.console.filter(e=>e.type==='pageerror').length,0,JSON.stringify(diagnostics.console));
  assert.deepEqual(diagnostics.network.filter(r=>r.status>=500),[]);
  diagnostics.passed=true;
} catch(error) {
  diagnostics.passed=false;
  diagnostics.failure=String(error.stack??error);
  if(tracking[0]) await capture(tracking[0],'diagnostic-failure.png').catch(()=>{});
  throw error;
} finally {
  await writeFile(artifact('browser-results.json'),JSON.stringify(diagnostics,null,2)+'\n');
  await browser.close();
}
console.log(diagnostics.checks.map(check=>'PASS '+check).join('\n'));
