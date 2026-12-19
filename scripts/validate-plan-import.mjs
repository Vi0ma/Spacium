import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const require=createRequire(new URL('../.local/browser/package.json',import.meta.url));
const {chromium,expect:playwrightExpect}=require('@playwright/test');
const expect=playwrightExpect.configure({timeout:25000});
const base=process.env.BASE_URL||'http://127.0.0.1:5173';
const output=new URL(process.env.PLAN_OUTPUT||'../.local/plan-import/',import.meta.url);
const source=name=>fileURLToPath(new URL('../samples/'+name,import.meta.url));
await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1080}});
page.setDefaultTimeout(25000);
const pageErrors=[];
page.on('pageerror',error=>pageErrors.push(error.message));
const button=name=>page.getByRole('button',{name,exact:true});
const grid=()=>page.getByRole('img',{name:'Polygon sketch grid',exact:true});
const floor=()=>page.locator('[data-space-floor]');
const expectedL='0,0 6000,0 6000,3000 3000,3000 3000,5000 0,5000';

async function api(path,method='GET',data){
  const csrf=await page.request.get(base+'/api/auth/csrf');
  assert.equal(csrf.status(),200);
  return page.request.fetch(base+'/api'+path,{method,data,headers:{'X-CSRF-TOKEN':(await csrf.json()).token}});
}
async function start(name){
  await page.goto(base+'/projects/new?scenario=CUSTOM');
  await page.getByLabel('Project name',{exact:true}).fill(name);
  await expect(button('Import 2D Plan — PDF/DXF')).toBeVisible();
}
async function create(){
  const pending=page.waitForResponse(r=>r.url()===base+'/api/projects'&&r.request().method()==='POST');
  await button('Create & open studio').click();
  const response=await pending;
  assert.equal(response.status(),201,await response.text());
  const project=await response.json();
  await page.waitForURL('**/studio/'+project.id);
  return project;
}
async function point(svg,x,z){
  return svg.evaluate((s,p)=>{
    const q=new DOMPoint(p.x,p.z).matrixTransform(s.getScreenCTM());
    return {x:q.x,y:q.y};
  },{x,z});
}
async function draw(x,z){
  await grid().scrollIntoViewIfNeeded();
  const p=await point(grid(),x,z);
  await page.mouse.click(p.x,p.y);
}
async function screenshot(name,locator=page){
  const path=fileURLToPath(new URL(name+'.png',output));
  if(locator===page)await page.screenshot({path,fullPage:true});
  else await locator.screenshot({path});
}
async function saved(id){
  const response=await api('/projects/'+id);
  assert.equal(response.status(),200,await response.text());
  return response.json();
}

try{
  const registration=await api('/auth/register','POST',{
    email:`plan-import-${randomUUID()}@example.test`,displayName:'Plan import acceptance',password:randomUUID(),
  });
  assert.equal(registration.status(),201,await registration.text());

  await start('DXF imported L-shaped room');
  await page.getByRole('spinbutton',{name:/^Room height/}).fill('3200');
  await button('Import 2D Plan — PDF/DXF').click();
  const file=page.getByLabel('PDF or DXF file');
  await file.setInputFiles({name:'damaged.dxf',mimeType:'text/plain',buffer:Buffer.from('damaged')});
  await expect(page.getByRole('alert')).toContainText('Invalid or unsupported DXF');
  await file.setInputFiles(source('plan-import-l-room.dxf'));
  await expect(page.getByLabel('Room boundary').locator('option')).toHaveCount(2);
  await page.getByLabel('Room boundary').selectOption('1');
  await expect(page.getByText(/0\.5 m × 0\.5 m/)).toBeVisible();
  await page.getByLabel('Room boundary').selectOption('0');
  await page.getByLabel('Distance unit').selectOption('m');
  await expect(page.getByLabel('Length of one drawing unit')).toHaveValue('0.001');
  await expect(page.getByText(/6 m × 5 m · 24\.000 m²/)).toBeVisible();
  await expect(button('Create & open studio')).toBeDisabled();
  await button('Use this floorplan').click();
  const dxf=await create();
  assert.deepEqual(dxf.space.size,{width:6000,height:3200,depth:5000});
  await button('Split View').click();
  await expect(floor()).toHaveAttribute('points',expectedL);

  await button('Furniture').click();
  await page.getByLabel('Search furniture').fill('Potted Plant');
  const card=page.locator('[data-furniture-id]').filter({hasText:'Potted Plant'}).first();
  await card.scrollIntoViewIfNeeded();
  const sourceBox=await card.boundingBox();
  const top=page.getByRole('img',{name:'Top view spatial editor',exact:true});
  const target=await point(top,1800,1600);
  await page.mouse.move(sourceBox.x+sourceBox.width/2,sourceBox.y+22);
  await page.mouse.down();
  await page.mouse.move(sourceBox.x+sourceBox.width/2+10,sourceBox.y+26,{steps:3});
  await page.mouse.move(target.x,target.y,{steps:12});
  await page.mouse.move(target.x+1,target.y+1);
  await expect(page.locator('.placement-feedback')).toContainText('Valid floor placement');
  await page.mouse.up();
  await expect(page.locator('[data-top-object-id]')).toHaveCount(1);
  const rotation=page.getByLabel('Rotation Y degrees');
  await rotation.fill('315');
  await rotation.press('Tab');
  const x=page.getByRole('spinbutton',{name:/^X\b/}), z=page.getByRole('spinbutton',{name:/^Z\b/});
  const oldX=await x.inputValue(), oldZ=await z.inputValue();
  await x.fill('4700');
  await z.fill('4000');
  await expect(button('Save project')).toBeDisabled();
  await x.fill(oldX);
  await z.fill(oldZ);
  const save=page.waitForResponse(r=>r.url().endsWith('/api/projects/'+dxf.id)&&r.request().method()==='PUT');
  await button('Save project').click();
  const response=await save;
  assert.equal(response.status(),200,await response.text());
  const withFurniture=await response.json();
  assert(withFurniture.objects[0].furniture);
  assert.equal(withFurniture.objects[0].rotationYDegrees,315);
  await page.reload();
  await button('Split View').click();
  await expect(floor()).toHaveAttribute('points',expectedL);
  await expect(page.locator('[data-top-object-id]')).toHaveCount(1);
  await expect(page.locator('.model-status')).toHaveAttribute('data-loaded-models',/^[1-9]/);
  await expect(page.locator('.viewport-scene canvas')).toBeVisible();
  assert.deepEqual(await saved(dxf.id),withFurniture);
  await screenshot('dxf-split-view');
  await button('3D Perspective').click();
  await expect(page.locator('.viewport-scene canvas')).toBeVisible();
  await screenshot('dxf-generated-room');
  console.log('PASS DXF L-shaped room, furniture drag/rotation, recess collision, save and reopen');

  await start('PDF traced living room');
  await button('Import 2D Plan — PDF/DXF').click();
  await file.setInputFiles(source('plan-import-trace.pdf'));
  await expect(page.getByLabel('PDF page')).toHaveValue('1');
  await page.getByLabel('PDF page').selectOption('2');
  await expect(grid().locator('image')).toBeVisible();
  const original=await grid().getAttribute('viewBox');
  await button('Zoom in').click();
  const zoomed=await grid().getAttribute('viewBox');
  assert.notEqual(zoomed,original);
  await button('Pan').click();
  const bounds=await grid().boundingBox();
  await page.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
  await page.mouse.down();
  await page.mouse.move(bounds.x+bounds.width/2+45,bounds.y+bounds.height/2+25,{steps:5});
  await page.mouse.up();
  assert.notEqual(await grid().getAttribute('viewBox'),zoomed);
  await button('Pan').click();
  await button('Fit plan').click();
  await page.getByLabel('Measured distance').fill('4');
  await draw(100,120);
  await draw(500,120);
  await button('Trace boundary').click();
  for(const [x,z] of [[100,120],[500,120],[500,420],[120,420]])await draw(x,z);
  await button('Delete vertex').click();
  await draw(100,420);
  await button('Close polygon').click();
  await expect(grid().locator('polygon')).toBeVisible();
  await expect(button('Use this floorplan')).toBeEnabled();
  await screenshot('pdf-tracing',page.getByRole('region',{name:'Import 2D Plan',exact:true}));
  await button('Use this floorplan').click();
  const pdf=await create();
  assert.equal(pdf.space.size.width,4000);
  assert(Math.abs(pdf.space.size.depth-3000)<=15);
  assert.equal(pdf.space.definition.footprint.length,4);
  await page.reload();
  await button('2D Top View').click();
  await expect(floor()).toHaveAttribute('points',pdf.space.definition.footprint.map(p=>`${p.x},${p.z}`).join(' '));
  assert.deepEqual(await saved(pdf.id),pdf);
  console.log('PASS PDF page choice, zoom/pan, calibration, trace corrections, geometry and reopen');

  await start('Manual Custom Space regression');
  await button('Import 2D Plan — PDF/DXF').click();
  await button('Cancel import').click();
  await button('New contour').click();
  await page.getByRole('spinbutton',{name:/^Grid extent/}).fill('4000');
  for(const [x,z] of [[0,0],[4000,0],[1000,2000]])await draw(x,z);
  await button('Close polygon').click();
  const manual=await create();
  assert.equal(manual.space.definition.footprint.length,3);
  assert.equal(manual.space.size.width,4000);
  assert.equal(manual.space.size.depth,2000);
  assert.deepEqual(pageErrors,[]);
  await writeFile(new URL('results.json',output),JSON.stringify({dxf:dxf.id,pdf:pdf.id,manual:manual.id,pageErrors},null,2));
  console.log('PASS manual sketch creation and no browser exceptions');
}catch(error){
  await screenshot('failure');
  throw error;
}finally{
  await browser.close();
}
