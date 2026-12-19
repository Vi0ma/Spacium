// Run against a local Vite dev server and API. Creates a disposable account and two projects.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const {chromium, expect} = createRequire(new URL('../.local/browser/package.json',import.meta.url))('@playwright/test');
const root = '.local/optimization-lab/';
await mkdir(root,{recursive:true});
const csv = await readFile('samples/bulk-import/container-packages.csv','utf8');
const browser = await chromium.launch({channel:'chrome'});
const page = await browser.newPage({viewport:{width:1440,height:900}});
const button = name => page.getByRole('button',{name,exact:true});
const lab = page.locator('.lab');
const select = lab.getByLabel('Project');
const errors = [];
page.on('pageerror',e => errors.push(e.message));
const preview = '**/api/optimizations/previews';
page.setDefaultTimeout(15000);
try {
  await page.goto('http://127.0.0.1:5173/',{waitUntil:'networkidle'});
  await button('Create an account').click();
  await page.getByLabel('Display name').fill('Lab verification');
  await page.getByLabel('Email',{exact:true}).fill('lab-'+randomUUID().slice(0,8)+'@example.com');
  await page.getByLabel('Password',{exact:true}).fill(randomUUID());
  await button('Create account').click();
  const link = page.getByRole('link',{name:'Optimization Lab'});
  await link.waitFor();
  const project = await page.evaluate(async csv => {
    const {api} = await import('/src/api.ts');
    const {parseCsv,previewImport,buildImport} = await import('/src/studio/bulkImport.ts');
    const objects = buildImport(previewImport(parseCsv(csv),'mm','kg',0),0,'container-packages.csv','');
    const defaults = (await api.scenarios()).find(s=>s.id==='TRUCK').defaults;
    const draft = {scenario:'TRUCK',space:{...defaults,size:{width:2450,height:2600,depth:6200}},version:0};
    const snapshot = await api.create({...draft,name:'Regional freight · Truck 06',objects});
    await api.create({...draft,name:'Empty truck',objects:[]});
    return snapshot;
  },csv);
  assert.equal(project.objects.length,50);
  const requests = [];
  const writes = [];
  page.on('request',req=>{
    if(req.url().endsWith('/optimizations/previews')) requests.push(req.postDataJSON().objects.length);
    if(req.url().includes('/projects') && req.method()!=='GET') writes.push(req.method());
  });
  await link.click();
  await expect(page).toHaveURL(/optimization-lab$/);
  await select.selectOption(project.id);
  await button('Reports').click();
  await expect(button('Print / Save as PDF')).toHaveCount(0);
  await button('Overview').click();
  const response = page.waitForResponse(preview);
  await button('Run Analysis').click();
  const raw = await response;
  assert.ok(raw.ok(),await raw.text());
  const result = (await raw.json()).proposals[0].result;
  const {metrics:m} = result;
  console.log(m,result.executionTimeMs,result.unplaced.map(u=>u.reason));
  assert.equal(m.placedCount+m.unplacedCount,50);
  await expect(lab.locator('.lab-kpis dd')).toHaveText(['50',String(m.placedCount),String(m.unplacedCount),m.utilizationPercent.toLocaleString('en-US')+'%',result.executionTimeMs.toLocaleString('en-US')+' ms']);
  await expect(lab.locator('.lab-gauge')).toHaveCount(3);
  await expect(lab).toContainText('OVERSIZED');
  await expect(lab).toContainText('Oversized display crate');
  await expect(lab).toContainText('Remaining volume is theoretical');
  await button('Benchmark').click();
  await expect(lab).toContainText('100 objects · Unavailable');
  await button('Run Benchmark').click();
  await expect(lab.locator('tbody tr')).toHaveCount(3,{timeout:60000});
  assert.deepEqual(requests,[50,10,25,50]);
  await expect(lab.locator('.lab-chart svg')).toHaveCount(6);
  console.log(await lab.locator('table').innerText());
  await button('Reports').click();
  await expect(lab.locator('.lab-report')).toContainText(result.algorithm);
  await expect(lab.locator('.lab-report tbody tr')).toHaveCount(3);
  await page.evaluate(()=>{window.print=()=>window.printRequested=true});
  await button('Print / Save as PDF').click();
  assert.ok(await page.evaluate(()=>window.printRequested));
  for (const [width,height] of [[1440,900],[1366,768],[390,844]]) {
    await page.setViewportSize({width,height});
    for (const theme of ['light','dark']) {
      if(await page.locator('html').getAttribute('data-theme')!==theme)
        await page.locator('.topbar .theme-toggle').click();
      await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
      for (const tab of ['Overview','Benchmark','Reports']) {
        await button(tab).click();
        await page.evaluate(()=>window.scrollTo(0,0));
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tab+' overflow at '+width);
        await page.screenshot({path:root+tab+'-'+width+'-'+theme+'.png',animations:'disabled'});
      }
    }
  }
  await page.emulateMedia({media:'print'});
  await expect(page.locator('.sidebar')).toBeHidden();
  await expect(lab.locator('.lab-tools')).toBeHidden();
  await page.pdf({path:root+'report.pdf',preferCSSPageSize:true,printBackground:true});
  await page.emulateMedia({media:'screen'});
  await page.setViewportSize({width:1440,height:900});
  await select.selectOption({label:'Empty truck'});
  await expect(lab.locator('.lab-report,.lab-kpis')).toHaveCount(0);
  await select.selectOption(project.id);
  await expect(lab).toContainText('Ready for analysis');
  await page.route(preview,route=>route.abort(),{times:1});
  await button('Run Analysis').click();
  await expect(lab.getByRole('alert')).toBeVisible();
  await button('Run Analysis').click();
  await expect(lab.locator('.lab-kpis')).toBeVisible();
  await button('Benchmark').click();
  const before = requests.length;
  let release;
  const gate = new Promise(resolve=>release=resolve);
  await page.route(preview,async route=>{await gate;await route.continue()},{times:1});
  await button('Run Benchmark').click();
  await button('Cancel benchmark').click();
  release();
  await expect(lab).toContainText('Benchmark cancelled');
  assert.equal(requests.length,before+1);
  await button('Overview').click();
  let resume;
  const hold = new Promise(resolve=>resume=resolve);
  await page.route(preview,async route=>{await hold;await route.continue()},{times:1});
  const stale = page.waitForResponse(preview);
  await button('Run Analysis').click();
  await select.selectOption({label:'Empty truck'});
  await select.selectOption(project.id);
  resume();
  await (await stale).finished();
  await expect(lab).toContainText('Ready for analysis');
  assert.deepEqual(writes,[]);
  assert.deepEqual(await page.evaluate(async id=>(await import('/src/api.ts')).api.project(id),project.id),project);
  await button('Run Analysis').click();
  await expect(lab.locator('.lab-kpis')).toBeVisible();
  const org = await page.evaluate(async()=> {
    const {request} = await import('/src/http.ts');
    const original = (await request('/auth/me')).activeOrganizationId;
    const second = await request('/organizations','POST',{name:'Second lab'});
    await request('/organizations/'+original+'/select','POST');
    return second;
  });
  await page.reload({waitUntil:'networkidle'});
  await select.selectOption(project.id);
  await button('Run Analysis').click();
  await expect(lab.locator('.lab-kpis')).toBeVisible();
  await page.getByLabel('Active organization').selectOption(org.id);
  await expect(page).toHaveURL('http://127.0.0.1:5173/');
  await link.click();
  await expect(lab).toContainText('Create a project');
  await expect(lab.locator('.lab-kpis')).toHaveCount(0);
  assert.deepEqual(errors,[]);
  await writeFile(root+'verification.json',JSON.stringify({metrics:m,requests,writes,errors},null,2));
  console.log('Optimization Lab journey passed');
} catch(error) {
  console.error((await page.locator('body').innerText()).slice(-1100),errors);
  throw error;
} finally {
  await browser.close();
}
