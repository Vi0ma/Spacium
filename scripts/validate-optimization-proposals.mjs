import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve,sep} from 'node:path';

const require=createRequire(new URL('../.local/browser/package.json',import.meta.url));
const {chromium,expect:playwrightExpect}=require('@playwright/test');
const expect=playwrightExpect.configure({timeout:20000});
const base=process.env.BASE_URL ?? 'http://127.0.0.1:15117';
const beforeAfter=process.argv.includes('--before-after');
const compare=beforeAfter||process.argv.includes('--compare');
const evidence=process.env.P1_EVIDENCE_DIR
  ? pathToFileURL(resolve(process.env.P1_EVIDENCE_DIR)+sep)
  : new URL(beforeAfter?'../.local/p1.3/evidence/':compare?'../.local/p1.2/evidence/':'../.local/p1.1/frontend-evidence/',import.meta.url);
const artifact=name=>fileURLToPath(new URL(name,evidence));
const scenarioFixture=JSON.parse(await readFile(new URL('../samples/optimization/previews-three-input.json',import.meta.url),'utf8'));
await mkdir(evidence,{recursive:true});
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL??'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const diagnostics={scenarios:[],comparison:[],console:[],network:[],checks:[],screenshots:[]};
const tracking=[];

async function pageFor(role) {
  const page=await browser.newPage({viewport:{width:1440,height:900},colorScheme:'light'});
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
const comparisonDialog=page=>page.getByRole('dialog',{name:'Compare arrangements'});
const beforeAfterDialog=page=>page.getByRole('dialog',{name:'Before / After',exact:true});
const afterPaint=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
async function changedPixels(page,first,second) {
  return page.evaluate(async images=>{
    const [a,b]=await Promise.all(images.map(async base64=>createImageBitmap(await (await fetch('data:image/png;base64,'+base64)).blob())));
    if(a.width!==b.width||a.height!==b.height)return 1;
    const context=new OffscreenCanvas(a.width,a.height).getContext('2d',{willReadFrequently:true});
    context.drawImage(a,0,0);
    const original=context.getImageData(0,0,a.width,a.height).data;
    context.drawImage(b,0,0);
    const actual=context.getImageData(0,0,a.width,a.height).data;
    let different=0;
    for(let index=0;index<original.length;index+=4) {
      if(Math.max(Math.abs(original[index]-actual[index]),Math.abs(original[index+1]-actual[index+1]),
        Math.abs(original[index+2]-actual[index+2]))>12)different++;
    }
    return different/(a.width*a.height);
  },[first.toString('base64'),second.toString('base64')]);
}
async function openBeforeAfter(page,workload,trigger=button(page,'Before / After')) {
  const start=performance.now();
  await trigger.click();
  const dialog=beforeAfterDialog(page);
  await expect(dialog.getByRole('img',{name:'Before top view'})).toBeVisible();
  await expect(dialog.getByRole('img',{name:'After top view'})).toBeVisible();
  await afterPaint(page);
  diagnostics.comparison.push({workload,action:'before / after open and paint',ms:performance.now()-start,
    footprints:await dialog.locator('[data-comparison-object]').count()});
  const frames=await dialog.locator('.comparison-plan').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('viewBox')));
  assert.equal(new Set(frames).size,1);
  return dialog;
}
async function openComparison(page,workload,count) {
  const start=performance.now();
  await button(page,'Compare arrangements').click();
  const dialog=comparisonDialog(page), plans=dialog.locator('.comparison-plan');
  await expect(dialog).toBeVisible();
  await expect(plans).toHaveCount(count);
  await afterPaint(page);
  diagnostics.comparison.push({workload,action:'open and paint',ms:performance.now()-start,plans:count,
    footprints:await dialog.locator('[data-comparison-object]').count()});
  const frames=await plans.evaluateAll(elements=>elements.map(element=>element.getAttribute('viewBox')));
  assert.equal(new Set(frames).size,1);
  assert.ok(await page.locator('canvas').count()<=1);
  return dialog;
}
async function compareSelection(page,workload,number) {
  const radio=comparisonDialog(page).getByRole('radio',{name:`Proposal ${number}`,exact:true});
  const start=performance.now();
  await radio.check();
  await expect(radio).toBeChecked();
  await afterPaint(page);
  diagnostics.comparison.push({workload,action:'select and paint',ms:performance.now()-start});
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
  for (const [width,height] of [[1920,1080],[1440,900],[1366,768]]) {
    await page.setViewportSize({width,height});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    await expect(page.locator('.viewport canvas')).toBeVisible();
    await capture(page,`studio-default-${width}.png`);
  }
  await page.setViewportSize({width:1440,height:900});
  const title=page.getByLabel('Project name',{exact:true});
  await title.fill('P1.1 unsaved working title');
  await expect(button(page,'Undo')).toBeEnabled();
  const initial=await optimize(page,truck,3);
  await expect(selector(page)).toHaveValue('proposal-1');
  await expect(selector(page).locator('option')).toHaveCount(3);
  await capture(page,'truck-proposal-selector-light.png');
  if(compare) {
    const dialog=await openComparison(page,'TRUCK · 3 objects',3);
    const ref=dialog.getByRole('radio',{name:'Proposal 1 (reference)'});
    await expect(ref).toBeChecked();
    await ref.focus();
    await page.keyboard.press('ArrowRight');
    await expect(dialog.getByRole('radio',{name:'Proposal 2',exact:true})).toBeChecked();
    const objects=dialog.locator(`[data-comparison-object="${scenarioFixture.objects[1].id}"]`);
    assert.equal(new Set(await objects.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('fill')))).size,1);
    assert.equal(new Set(await objects.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('points')))).size,3);
    const utilization=dialog.getByRole('row',{name:/Gross volume utilization/});
    const values=await utilization.getByRole('cell').allTextContents();
    assert.equal(new Set(values).size,1);
    await capture(page,'comparison-truck-three.png');
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(button(page,'Compare arrangements')).toBeFocused();
    await expect(selector(page)).toHaveValue('proposal-2');
    await button(page,'Switch to dark mode').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
    await openComparison(page,'TRUCK · dark theme',3);
    await capture(page,'comparison-truck-dark.png');
    await button(page,'Back to Studio').click();
    await button(page,'Switch to light mode').click();
    await expect(selector(page)).toHaveValue('proposal-2');
    assert.deepEqual(await json(await api(page,'/projects/'+truck.id)),truck);
  }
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
  if(compare) {
    await openComparison(page,'TRUCK · 3 objects',3);
    await compareSelection(page,'TRUCK · 3 objects',3);
    if(beforeAfter) {
      const dialog=await openBeforeAfter(page,'TRUCK · 3 objects',comparisonDialog(page).getByRole('button',{name:'Before / After',exact:true}));
      await expect(dialog.getByLabel('Arrangement proposal')).toHaveValue('proposal-3');
      const beforeSvg=dialog.getByRole('img',{name:'Before top view'});
      const afterSvg=dialog.getByRole('img',{name:'After top view'});
      const original=await beforeSvg.innerHTML(), third=await afterSvg.innerHTML();
      await dialog.getByLabel('Arrangement proposal').selectOption('proposal-2');
      assert.equal(await beforeSvg.innerHTML(),original);
      assert.notEqual(await afterSvg.innerHTML(),third);
      await dialog.getByLabel('Arrangement proposal').selectOption('proposal-3');
      await expect(dialog.getByRole('row',{name:/Gross volume utilization/})).toContainText('+13.33 pp');
      await capture(page,'before-after-truck-2d.png');
      await button(page,'Inspect Before in 3D').click();
      const inspection=page.getByRole('group',{name:'Before / After inspection'});
      await expect(inspection.getByRole('status')).toContainText('Viewing Before');
      const canvas=page.locator('canvas');
      await canvas.scrollIntoViewIfNeeded();
      const originalCanvas=await canvas.elementHandle();
      const area=await canvas.boundingBox();
      const defaultCamera=await canvas.screenshot();
      await page.mouse.move(area.x+area.width*0.55,area.y+area.height*0.45);
      await page.mouse.down({button:'left'});
      await page.mouse.move(area.x+area.width*0.68,area.y+area.height*0.51,{steps:10});
      await page.mouse.up({button:'left'});
      await expect.poll(async()=>{
        const first=await canvas.screenshot();
        await afterPaint(page);
        return (await canvas.screenshot()).equals(first);
      }).toBe(true);
      const beforeImage=await canvas.screenshot();
      const orbitDifference=await changedPixels(page,defaultCamera,beforeImage);
      assert.ok(orbitDifference>0.02,'The test must move the camera before checking preservation');
      await capture(page,'before-truck-3d.png');
      const started=performance.now();
      await inspection.getByRole('button',{name:'Show After'}).click();
      await expect(inspection.getByRole('status')).toContainText('Viewing After');
      await afterPaint(page);
      diagnostics.comparison.push({workload:'TRUCK · 3 objects',action:'toggle 3D and paint',ms:performance.now()-started});
      await expect(canvas).toHaveCount(1);
      assert.ok(await originalCanvas.evaluate(node=>node.isConnected));
      await capture(page,'after-truck-3d.png');
      await inspection.getByRole('button',{name:'Show Before'}).click();
      let restoredDifference;
      await expect.poll(async()=>{
        restoredDifference=await changedPixels(page,beforeImage,await canvas.screenshot());
        return restoredDifference;
      }).toBeLessThan(0.01);
      diagnostics.cameraCheck={orbitDifference,restoredDifference};
      await expect(selector(page)).toHaveValue('proposal-3');
    } else await button(page,'Inspect selected in 3D').click();
    await expect(comparisonDialog(page)).toHaveCount(0);
    await expect(button(page,'3D Perspective')).toHaveAttribute('aria-pressed','true');
    if(!beforeAfter)await expect(page.getByLabel('Arrangement viewport')).toBeFocused();
    await expect(selector(page)).toHaveValue('proposal-3');
  } else await selector(page).selectOption('proposal-3');
  const save=saveResponse(page,truck);
  await button(page,beforeAfter?'Accept & save optimized arrangement':'Accept & save arrangement').click();
  const packed=await json(await save);
  const selected=acceptedPreview.proposals[2].result;
  assert.equal(packed.version,truck.version+1);
  assert.equal(packed.name,'P1.1 unsaved working title');
  for(const box of packed.objects) assert.deepEqual(box,selected.placements.find(item=>item.id===box.id));
  await open(page,packed);
  await expect(page.locator('.object-row.unplaced')).toHaveCount(0);
  assert.deepEqual(await json(await api(page,'/projects/'+packed.id)),packed);
  diagnostics.checks.push('Only the selected proposal is saved and reopened with the updated version');
  if(beforeAfter) {
    const invalid=await create(page,'TRUCK',truck.space,initial.proposals[0].result.placements);
    await open(page,invalid);
    await page.locator(`.scene-branch[data-object-id="${invalid.objects[1].id}"] > .scene-entry > .object-row`).click();
    const positionX=page.locator('.editor-fieldset input[type="number"]').first();
    await expect(positionX).toHaveValue(String(invalid.objects[1].position.x));
    await positionX.fill('0');
    await expect(page.getByRole("link",{name:/validation issue/})).toBeVisible();
    await optimize(page,invalid,3);
    const dialog=await openBeforeAfter(page,'TRUCK · invalid starting placement');
    await expect(dialog.getByText(/Before is invalid/)).toBeVisible();
    await expect(dialog.getByRole('row',{name:/Gross volume utilization/})).toContainText('Unavailable');
    await expect(dialog.getByRole('img',{name:'Before top view'}).locator('[data-comparison-object]')).toHaveCount(3);
    await dialog.getByText(/Original placement issues/).click();
    await capture(page,'before-after-invalid.png');
    await button(page,'Inspect Before in 3D').click();
    await expect(page.getByRole('group',{name:'Before / After inspection'}).getByRole('status')).toContainText('Viewing Before');
    await capture(page,'before-invalid-3d.png');
    await button(page,'Cancel preview').click();
    await expect(positionX).toHaveValue('0');
    assert.deepEqual(await json(await api(page,'/projects/'+invalid.id)),invalid);
  }

  const pallet=await create(page,'PALLET',{size:{width:40,height:40,depth:40},maxWeightGrams:1000},
    [{...scenarioFixture.objects[0],geometry:{type:'BOX',width:40,height:40,depth:40},size:{width:40,height:40,depth:40}}]);
  await open(page,pallet);
  await optimize(page,pallet,1);
  await expect(selector(page)).toHaveCount(0);
  await expect(panel(page).getByText('1 proposal found out of 3 requested.')).toBeVisible();
  await capture(page,'pallet-single-proposal.png');
  if(compare) {
    await button(page,'Fullscreen').click();
    await expect(page.getByLabel('Studio workspace')).toHaveAttribute('data-fullscreen-mode',/native|fallback/);
    const dialog=await openComparison(page,'PALLET · 1 object in fullscreen',1);
    await expect(dialog.getByText(/no distinct alternative/)).toBeVisible();
    const fullscreen=await page.getByLabel('Studio workspace').getAttribute('data-fullscreen-mode');
    diagnostics.fullscreen=fullscreen;
    await capture(page,'comparison-pallet-fullscreen.png');
    await button(page,'Back to Studio').click();
    if(beforeAfter) {
      await openBeforeAfter(page,'PALLET · fullscreen');
      await capture(page,'before-after-fullscreen.png');
      await button(page,'Back to Studio').click();
    }
    await expect(page.getByLabel('Studio workspace')).toHaveAttribute('data-fullscreen-mode',fullscreen);
    await button(page,'Exit Fullscreen').click();
  }
  await button(page,'Cancel preview').click();

  const container=await create(page,'CONTAINER',scenarioFixture.space,[{...scenarioFixture.objects[0],allowedOrientations:['XYZ','ZYX']}]);
  await open(page,container);
  await optimize(page,container,2);
  await expect(selector(page).locator('option')).toHaveCount(2);
  if(compare) {
    await page.setViewportSize({width:390,height:844});
    const dialog=await openComparison(page,'CONTAINER · 1 object on narrow viewport',2);
    const bounds=await dialog.boundingBox();
    assert.ok(bounds.x>=0&&bounds.x+bounds.width<=390);
    assert.ok(await dialog.locator('.proposal-comparison-plans').evaluate(node=>node.scrollWidth>node.clientWidth));
    await compareSelection(page,'CONTAINER · 1 object on narrow viewport',2);
    await capture(page,'comparison-container-responsive.png');
    await button(page,'Back to Studio').click();
    await expect(selector(page)).toHaveValue('proposal-2');
    if(beforeAfter) {
      const narrow=await openBeforeAfter(page,'CONTAINER · 390 px');
      assert.ok(await narrow.locator('.proposal-comparison-plans').evaluate(node=>node.scrollWidth>node.clientWidth));
      await capture(page,'before-after-responsive.png');
      await button(page,'Back to Studio').click();
    }
    await page.setViewportSize({width:1500,height:1050});
  } else await selector(page).selectOption('proposal-2');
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
  if(compare) {
    const editorGeometry=await shape(page,furniture.id).getAttribute('points');
    const dialog=await openComparison(page,'CUSTOM · mixed geometry and imported furniture',customPreview.returnedProposals);
    const locked=dialog.locator(`[data-comparison-object="${furniture.id}"][data-locked="true"]`);
    await expect(locked).toHaveCount(customPreview.returnedProposals);
    assert.ok((await locked.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('points')))).every(points=>points===editorGeometry));
    await expect(dialog.locator('[data-comparison-floor]')).toHaveCount(customPreview.returnedProposals);
    await expect(dialog.locator('[data-comparison-obstacle]')).toHaveCount(customPreview.returnedProposals);
    await expect(dialog.locator('[data-comparison-zone]')).toHaveCount(customPreview.returnedProposals);
    await expect(dialog.getByRole('row',{name:/Estimated usable room volume/})).toBeVisible();
    await capture(page,'comparison-custom-geometry.png');
    await button(page,'Back to Studio').click();
    if(beforeAfter) {
      const pair=await openBeforeAfter(page,'CUSTOM · imported furniture');
      const locked=pair.locator(`[data-comparison-object="${furniture.id}"][data-locked="true"]`);
      await expect(locked).toHaveCount(2);
      assert.equal(new Set(await locked.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('points')))).size,1);
      await expect(pair.locator('[data-comparison-obstacle]')).toHaveCount(2);
      await expect(pair.locator('[data-comparison-zone]')).toHaveCount(2);
      await capture(page,'before-after-furniture.png');
      await button(page,'Back to Studio').click();
    }
  }
  await button(page,'Cancel preview').click();
  diagnostics.checks.push('Concave CUSTOM has an obstacle, forbidden zone, cylinder and genuinely imported GLB with preserved locked manual yaw');

  await open(page,pallet);
  const releaseProject=await holdPreviewResponse(page);
  try {
    await page.getByRole('link',{name:'Projects',exact:true}).click();
    await button(page,'Discard & leave').click();
    await page.getByRole('link',{name:`Open ${packed.name} in Studio`,exact:true}).click();
    await expect(page.getByLabel('Project name')).toHaveValue(packed.name);
  } finally { await releaseProject(); }
  await expect(panel(page)).toHaveCount(0);

  const another=await json(await api(page,'/organizations','POST',{name:'Other isolated P1.1 workspace'}),201);
  assert.equal((await api(page,`/organizations/${owner.organizationId}/select`,'POST')).status(),204);
  await open(page,pallet);
  const releaseOrganization=await holdPreviewResponse(page);
  try {
    await button(page,'Expand navigation and account').click();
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
  if(compare) {
    const stacked=await create(page,'PALLET',{size:{...limitSize,height:80},maxWeightGrams:1000},[1,2].map(()=>({
      ...scenarioFixture.objects[0],id:randomUUID(),size:limitSize,geometry:{type:'BOX',...limitSize},unplaced:true,
    })));
    await open(page,stacked);
    const arrangements=await optimize(page,stacked,1);
    const dialog=await openComparison(page,'PALLET · vertical stack',1);
    const floor=arrangements.proposals[0].result.placements.find(box=>box.position.y===0);
    const raised=arrangements.proposals[0].result.placements.find(box=>box.position.y===40);
    assert.ok(floor&&raised);
    await expect(dialog.locator('[data-comparison-object]')).toHaveCount(1);
    await expect(dialog.locator(`[data-comparison-object="${floor.id}"]`)).toHaveCount(1);
    await dialog.getByLabel('Object base level').selectOption('40');
    await expect(dialog.locator(`[data-comparison-object="${raised.id}"]`)).toHaveCount(1);
    await expect(dialog.locator(`[data-comparison-object="${floor.id}"]`)).toHaveCount(0);
    await capture(page,'comparison-pallet-stack-level.png');
    await button(page,'Back to Studio').click();
    if(beforeAfter) {
      const pair=await openBeforeAfter(page,'PALLET · stacked load');
      await pair.getByLabel('Object base level').selectOption('40');
      await expect(pair.getByRole('img',{name:'After top view'}).locator(`[data-comparison-object="${raised.id}"]`)).toBeVisible();
      await expect(pair.getByRole('img',{name:'Before top view'}).locator('[data-comparison-object]')).toHaveCount(0);
      await capture(page,'before-after-stack.png');
      await button(page,'Back to Studio').click();
    }
    await button(page,'Cancel preview').click();

    const medium=await create(page,'CONTAINER',{size:{width:1600,height:600,depth:2600},maxWeightGrams:20000},
      Array.from({length:100},(_,i)=>{
        const size={width:30+20*(i%8),height:40,depth:40};
        return {...scenarioFixture.objects[0],id:randomUUID(),size,geometry:{type:'BOX',...size},unplaced:true};
      }));
    await open(page,medium);
    await button(page,'2D Top View').click();
    await optimize(page,medium,3);
    await openComparison(page,'CONTAINER · 100 objects per proposal',3);
    await compareSelection(page,'CONTAINER · 100 objects per proposal',2);
    await capture(page,'comparison-container-100.png');
    await button(page,'Back to Studio').click();
    await button(page,'Cancel preview').click();
  }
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
  if(compare) {
    const dialog=await openComparison(page,'PALLET · 500 objects',1);
    await expect(dialog.locator('[data-comparison-object]')).toHaveCount(500);
    await expect(dialog.getByRole('status')).toContainText('shared search budget');
    await capture(page,'comparison-pallet-500.png');
    await button(page,'Back to Studio').click();
    if(beforeAfter) {
      const pair=await openBeforeAfter(page,'PALLET · 500 objects');
      await expect(pair.getByRole('img',{name:'After top view'}).locator('[data-comparison-object]')).toHaveCount(500);
      await expect(pair.getByRole('status').filter({hasText:'shared search budget'})).toBeVisible();
      await capture(page,'before-after-pallet-500.png');
      await button(page,'Back to Studio').click();
    }
  }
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
  await expect(button(viewer,'Compare arrangements')).toHaveCount(0);
  await expect(button(viewer,'Before / After')).toHaveCount(0);
  assert.equal((await api(viewer,'/optimizations/previews','POST',{scenario:custom.scenario,space:custom.space,objects:custom.objects})).status(),403);
  await capture(viewer,'viewer-read-only.png');
  diagnostics.checks.push('The isolated organization and VIEWER guard both UI and HTTP');
  if(compare) diagnostics.checks.push('Comparison preserves scale, object colors, stacked levels, keyboard selection, fullscreen and narrow layout');
  if(beforeAfter) diagnostics.checks.push('Before / After preserves the original draft, switches a single camera, handles invalid layouts and saves only the selected After');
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
