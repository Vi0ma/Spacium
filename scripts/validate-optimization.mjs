import {authenticatedOptions} from './browser-auth.mjs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const require=createRequire(new URL('../.local/browser/package.json',import.meta.url));
const {chromium,expect:pwExpect}=require('@playwright/test');
const expect=pwExpect.configure({timeout:20000});
const base=process.env.BASE_URL||'http://127.0.0.1:5173';
const output=new URL('../.local/optimization-validation/',import.meta.url);await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({...await authenticatedOptions(),viewport:{width:1600,height:1100}});page.setDefaultTimeout(20000);
const results=[],projects=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
const stamp=Date.now();
async function check(name,fn){try{await fn();results.push({name,status:'PASS'});console.log('PASS',name);}catch(e){results.push({name,status:'FAIL',error:e.message});await page.screenshot({path:fileURLToPath(new URL('failure.png',output)),fullPage:true});throw e;}}
async function get(id){const r=await page.request.get(`${base}/api/projects/${id}`);assert.equal(r.status(),200);return r.json();}
async function add(name){await page.getByRole('button',{name:'Library',exact:true}).click();await page.locator('.library-mini').filter({has:page.getByText(name,{exact:true})}).getByRole('button').click();await expect(page.getByRole('heading',{name:'Object properties'})).toBeVisible();}
async function optimize(){const response=page.waitForResponse(r=>r.url().endsWith('/api/optimizations/previews')&&r.request().method()==='POST');await page.getByRole('button',{name:'Optimize Space',exact:true}).click();const r=await response;assert.equal(r.status(),200,await r.text());await expect(page.getByRole('region',{name:'Optimization preview'})).toBeVisible();return {result:(await r.json()).proposals[0].result,input:r.request().postDataJSON()};}
try{
  if(process.argv.includes('--reopen')){
    const prior=JSON.parse(await readFile(new URL('results.json',output),'utf8'));
    for(const saved of prior.projects)await check(`${saved.scenario}: optimized inventory survives backend restart`,async()=>{
      await page.goto(base+'/studio/'+saved.id);await expect(page.locator('.object-row')).toHaveCount(saved.snapshot.objects.length);
      assert.deepEqual(await get(saved.id),saved.snapshot);await expect(page.locator('canvas')).toBeVisible();projects.push(saved);
    });
  }else for(const scenario of ['TRUCK','PALLET','CONTAINER']){
    let id,name=`M2 validation ${scenario} ${stamp}`,first,inventory,baseline,snapshot;
    await check(`${scenario}: create project and unsaved overlapping mixed inventory with a lock`,async()=>{
      await page.goto(base+'/projects/new');await page.getByLabel('Project name',{exact:true}).fill(name);
      await page.getByRole('button',{name:new RegExp(scenario==='PALLET'?'Pallet Optimization':scenario==='TRUCK'?'Truck Loading':'Container Loading')}).click();
      await page.getByRole('button',{name:'Create & open studio'}).click();await expect(page).toHaveURL(/\/studio\/[0-9a-f-]+$/);id=page.url().split('/').at(-1);
      await add('Heavy crate');await page.getByLabel('Lock object position',{exact:true}).check();
      await add('Standard carton');await add('Standard carton');await add('Heavy crate');await add('Fragile equipment');
      await expect(page.locator('.object-row')).toHaveCount(5);await expect(page.getByRole('button',{name:'Save project',exact:true})).toBeDisabled();
      baseline=await get(id);assert.equal(baseline.objects.length,0);
    });
    await check(`${scenario}: real preview validates geometry, locks and calculated statistics`,async()=>{
      const response=await optimize();first=response.result;inventory=response.input;
      assert.equal(first.algorithm,'EXTREME_POINT_MIXED_FOOTPRINT_V2');assert.equal(first.validation.valid,true);
      assert.equal(first.placements.length+first.unplaced.length,5);
      const lock=inventory.objects.find(b=>b.locked);assert.deepEqual(first.placements.find(b=>b.id===lock.id),lock);
      const m=first.metrics,used=first.placements.reduce((n,b)=>n+b.size.width*b.size.height*b.size.depth,0),weight=first.placements.reduce((n,b)=>n+b.weightGrams,0);
      assert.equal(m.usedVolumeMm3,used);assert.equal(m.loadedWeightGrams,weight);assert.equal(m.placedCount,first.placements.length);assert.equal(m.unplacedCount,first.unplaced.length);
      assert.equal(m.availableVolumeMm3,inventory.space.size.width*inventory.space.size.height*inventory.space.size.depth);
      assert.ok(Math.abs(m.utilizationPercent-100*used/m.availableVolumeMm3)<1e-9);
      await expect(page.locator('.optimization-stats').locator('div').filter({has:page.getByText('Objects placed',{exact:true})}).locator('dd')).toHaveText(String(m.placedCount));
      await expect(page.locator('.optimization-panel')).toContainText('Before: invalid arrangement');
      await expect(page.locator('.object-row.unplaced')).toHaveCount(first.unplaced.length);
      assert.equal(await page.locator('canvas').evaluate(c=>!!c.getContext('webgl2')),true);
      assert.deepEqual(await get(id),baseline);
      await page.screenshot({path:fileURLToPath(new URL(`${scenario.toLowerCase()}-preview.png`,output)),fullPage:true});
    });
    await check(`${scenario}: cancel restores exact unsaved positions and leaves database unchanged`,async()=>{
      await page.getByRole('button',{name:'Cancel preview',exact:true}).click();await expect(page.getByRole('region',{name:'Optimization preview'})).toHaveCount(0);
      await expect(page.locator('.object-row.unplaced')).toHaveCount(0);await expect(page.locator('.object-row')).toHaveCount(5);
      await expect(page.getByRole('button',{name:'Save project',exact:true})).toBeDisabled();
      const response=await optimize();assert.deepEqual(response.input,inventory);assert.deepEqual(response.result.placements,first.placements);assert.deepEqual(response.result.unplaced,first.unplaced);assert.deepEqual(response.result.metrics,first.metrics);
      assert.deepEqual(await get(id),baseline);
    });
    await check(`${scenario}: accept saves entire inventory and optimized poses, including unplaced objects`,async()=>{
      const response=page.waitForResponse(r=>r.url().endsWith('/api/projects/'+id)&&r.request().method()==='PUT');
      await page.getByRole('button',{name:'Accept & save arrangement',exact:true}).click();const r=await response;assert.equal(r.status(),200,await r.text());snapshot=await r.json();
      await expect(page.getByRole('region',{name:'Optimization preview'})).toHaveCount(0);await expect(page.getByText('Saved to database',{exact:false})).toBeVisible();
      assert.equal(snapshot.objects.length,5);const expected=new Map([...first.placements,...first.unplaced.map(u=>u.object)].map(b=>[b.id,b]));for(const b of snapshot.objects)assert.deepEqual(b,expected.get(b.id));
      assert.deepEqual(await get(id),snapshot);projects.push({id,scenario,snapshot,metrics:first.metrics,executionTimeMs:first.executionTimeMs,evaluatedCandidates:first.evaluatedCandidates});
    });
    await check(`${scenario}: browser refresh and project reopen preserve real placements and locks`,async()=>{
      await page.reload();await expect(page.getByLabel('Project name',{exact:true})).toHaveValue(name);await expect(page.locator('.object-row')).toHaveCount(5);
      await expect(page.locator('.object-row.unplaced')).toHaveCount(first.unplaced.length);assert.deepEqual(await get(id),snapshot);
      await page.getByRole('link',{name:'Projects',exact:true}).click();await page.getByRole('link',{name,exact:true}).click();await expect(page.locator('canvas')).toBeVisible();assert.deepEqual(await get(id),snapshot);
      await page.locator('.object-row').filter({hasText:'Heavy crate'}).first().click();await expect(page.getByLabel('Lock object position',{exact:true})).toBeChecked();
      await expect(page.getByRole('spinbutton',{name:/^X\b/})).toBeDisabled();
      await page.screenshot({path:fileURLToPath(new URL(`${scenario.toLowerCase()}-saved.png`,output)),fullPage:true});
    });
    await check(`${scenario}: valid before/after comparison uses actual persisted metrics`,async()=>{
      await optimize();await expect(page.locator('.comparison')).toContainText('Before: '+first.metrics.utilizationPercent.toFixed(2)+' %');
      await page.getByRole('button',{name:'Cancel preview',exact:true}).click();assert.deepEqual(await get(id),snapshot);
    });
  }
  await check('No unhandled browser errors',async()=>assert.deepEqual(errors,[]));
}catch(e){console.error(e);process.exitCode=1;}finally{
  await writeFile(new URL(process.argv.includes('--reopen')?'restart-results.json':'results.json',output),JSON.stringify({runAt:new Date().toISOString(),results,projects,pageErrors:errors},null,2));await browser.close();
  console.log(`${results.filter(r=>r.status==='PASS').length} PASS; ${results.filter(r=>r.status==='FAIL').length} FAIL`);
}
