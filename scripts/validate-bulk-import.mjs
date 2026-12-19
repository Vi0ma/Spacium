import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve,sep} from 'node:path';

const require = createRequire(new URL('../.local/browser/package.json', import.meta.url));
const {chromium, expect: playwrightExpect} = require('@playwright/test');
const expect = playwrightExpect.configure({timeout: 25000});
const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
const output = process.env.BULK_IMPORT_EVIDENCE_DIR
  ? pathToFileURL(resolve(process.env.BULK_IMPORT_EVIDENCE_DIR)+sep)
  : new URL('../.local/bulk-import/', import.meta.url);
const artifact = name => fileURLToPath(new URL(name, output));
const sample = name => fileURLToPath(new URL('../samples/bulk-import/' + name, import.meta.url));
const reopening = process.argv.includes('--reopen');
await mkdir(output, {recursive: true});
const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome', args: ['--enable-unsafe-swiftshader']});
const page = await browser.newPage({viewport: {width: 1600, height: 1050}, ...(reopening ? {storageState: artifact('browser-state.json')} : {})});
page.setDefaultTimeout(25000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const button = name => page.getByRole('button', {name, exact: true});
const rows = page.locator('.object-row');
const unplaced = page.locator('.object-row.unplaced');
const projectName = page.getByLabel('Project name', {exact: true});
const dialog = page.getByRole('dialog', {name: 'Import Excel / CSV'});
const importButton = button('Import Excel / CSV');
const confirm = dialog.getByRole('button', {name: 'Confirm import'});

async function api(tab, path, method = 'GET', data) {
  const csrf = await tab.request.get(base + '/api/auth/csrf');
  assert.equal(csrf.status(), 200);
  return tab.request.fetch(base + '/api' + path, {method, data, headers: {'X-CSRF-TOKEN': (await csrf.json()).token}});
}
async function register(tab) {
  const email = `bulk-import-${randomUUID()}@example.test`;
  const response = await api(tab, '/auth/register', 'POST', {email, displayName: 'Bulk import acceptance', password: randomUUID()});
  assert.equal(response.status(), 201, await response.text());
  return {email, session: await response.json()};
}
async function json(response, status = 200) {
  assert.equal(response.status(), status, await response.text());
  return response.json();
}
function assertIdentity(objects, expected) {
  assert.equal(objects.length, expected);
  assert.equal(new Set(objects.map(box => box.id)).size, expected);
  assert.equal(new Set(objects.map(box => box.instanceReference)).size, expected);
  for (const box of objects) assert.match(box.id, /^[0-9a-f-]{36}$/);
}
async function optimize() {
  const pending = page.waitForResponse(r => r.url().endsWith('/api/optimizations/previews') && r.request().method() === 'POST');
  await button('Optimize Space').click();
  const response = await pending;
  const result = (await json(response)).proposals[0].result;
  assert.equal(result.validation.valid, true);
  await expect(page.getByRole('region', {name: 'Optimization preview'})).toBeVisible();
  return {result, input: response.request().postDataJSON()};
}
async function savedBy(action, id) {
  const pending = page.waitForResponse(r => r.url().endsWith('/api/projects/' + id) && r.request().method() === 'PUT');
  await button(action).click();
  return json(await pending);
}
async function selectFile(file) {
  await importButton.click();
  await dialog.getByLabel('Spreadsheet').setInputFiles(file);
}

try {
  if (reopening) {
    const {id, snapshot} = JSON.parse(await readFile(artifact('results.json'), 'utf8'));
    await page.goto(base + '/studio/' + id);
    await expect(rows).toHaveCount(snapshot.objects.length);
    await expect(page.locator('canvas')).toBeVisible();
    assert.deepEqual(await json(await api(page, '/projects/' + id)), snapshot);
    assert.deepEqual(errors, []);
    console.log('PASS browser reopen preserves the exact snapshot after a Spring backend restart');
  } else {
    const {session} = await register(page);
    const name = 'Bulk import Container ' + Date.now();
    await page.goto(base + '/projects/new');
    await projectName.fill(name);
    await page.getByRole('button', {name: /Container Loading/}).click();
    await button('Create & open studio').click();
    await expect(page).toHaveURL(/\/studio\/[0-9a-f-]+$/);
    const id = page.url().split('/').at(-1);
    await projectName.fill(name + ' edited');
    const downloading = page.waitForEvent('download');
    await button('Download CSV Template').click();
    const download = await downloading;
    assert.match(await readFile(await download.path(), 'utf8'), /^reference,name,width,height,depth,weight,quantity\r?\n/);

    await selectFile(sample('container-packages.csv'));
    await expect(dialog.locator('.bulk-summary span')).toHaveText([
      '4 spreadsheet rows', '50 package instances', '488 kg total weight', '4 valid / 0 invalid rows',
    ]);
    await page.screenshot({path: artifact('csv-preview.png')});
    await confirm.click();
    await expect(rows).toHaveCount(50);
    await expect(unplaced).toHaveCount(50);
    const ids = () => page.locator('.scene-branch').evaluateAll(elements => elements.map(el => el.dataset.objectId));
    const importedIds = await ids();
    assert.equal(new Set(importedIds).size, 50);
    await page.screenshot({path: artifact('imported-inventory.png')});
    await button('Undo').click();
    await expect(rows).toHaveCount(0);
    await expect(projectName).toHaveValue(name + ' edited');
    await button('Redo').click();
    await expect(rows).toHaveCount(50);
    assert.deepEqual(await ids(), importedIds);
    console.log('PASS CSV preview, template download, unique IDs, one-step undo and exact redo');

    const before = await savedBy('Save project', id);
    assertIdentity(before.objects, 50);
    assert.deepEqual(before.objects.map(box => box.id), importedIds);
    assert.ok(before.objects.every(box => box.unplaced && box.geometry.type === 'BOX' && box.allowedOrientations.length === 6));
    assert.equal(before.objects.filter(box => box.sku === 'BOX-001').length, 28);
    assert.deepEqual(before.objects[0].size, {width: 400, height: 300, depth: 250});
    assert.equal(before.objects[0].weightGrams, 5000);
    assert.match(before.objects[0].description, /container-packages.csv, row 2/);
    await expect(page.getByText('Saved to database', {exact: false})).toBeVisible();

    const first = await optimize();
    assert.deepEqual(first.input.objects, before.objects);
    assert.equal(first.result.placements.length, 49);
    assert.equal(first.result.unplaced.length, 1);
    assert.equal(first.result.unplaced[0].reason, 'OVERSIZED');
    await expect(unplaced).toHaveCount(1);
    await expect(page.getByText('Oversized display crate', {exact: true}).first()).toBeVisible();
    await expect(page.locator('canvas')).toBeVisible();
    assert.equal(await page.locator('canvas').evaluate(canvas => !!canvas.getContext('webgl2')), true);
    await page.screenshot({path: artifact('optimization-3d.png'), fullPage: true});
    await button('Cancel preview').click();
    await expect(unplaced).toHaveCount(50);
    assert.deepEqual(await json(await api(page, '/projects/' + id)), before);
    const second = await optimize();
    assert.deepEqual(second.result.placements, first.result.placements);
    assert.deepEqual(second.result.unplaced, first.result.unplaced);
    const packed = await savedBy('Accept & save arrangement', id);
    assertIdentity(packed.objects, 50);
    assert.deepEqual(new Set(packed.objects.map(box => box.id)), new Set(importedIds));
    await page.reload();
    await expect(rows).toHaveCount(50);
    await expect(unplaced).toHaveCount(1);
    await page.getByRole('link', {name: 'Projects', exact: true}).click();
    await page.getByRole('link', {name: 'Open ' + name + ' edited in Studio', exact: true}).click();
    await expect(rows).toHaveCount(50);
    assert.deepEqual(await json(await api(page, '/projects/' + id)), packed);
    console.log('PASS real WebGL optimization, 49 placed and one oversized, cancel/rerun, accept, reload and reopen');

    await selectFile({name: 'malformed.csv', mimeType: 'text/csv', buffer: Buffer.from(
      'reference,name,width,height,depth,weight,quantity\nOK,Valid carton,400,300,250,5,2\nBAD,Bad carton,0,300,250,5,1.5')});
    await expect(dialog.getByRole('status')).toContainText('1 invalid rows');
    await expect(dialog.getByText(/Each dimension must convert/)).toBeVisible();
    await expect(confirm).toBeDisabled();
    await dialog.getByLabel('Spreadsheet').setInputFiles({name: 'broken.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('corrupt workbook')});
    await expect(dialog.getByRole('alert')).toContainText('unreadable');
    await expect(confirm).toBeDisabled();
    await dialog.getByLabel('Spreadsheet').setInputFiles(sample('container-additions.xlsx'));
    await expect(dialog.getByRole('status')).toContainText('3 package instances');
    await dialog.getByLabel('Worksheet').selectOption({label: 'Packages (cm and g)'});
    await dialog.getByLabel('Dimensions').selectOption('cm');
    await dialog.getByLabel('Weight').selectOption('g');
    await expect(dialog.getByRole('status')).toContainText('2 package instances');
    await expect(dialog.getByRole('status')).toContainText('9 kg total weight');
    await expect(dialog.getByText('325 × 220 × 260')).toBeVisible();
    await page.screenshot({path: artifact('xlsx-preview.png')});
    await confirm.click();
    await expect(rows).toHaveCount(52);
    const snapshot = await savedBy('Save project', id);
    assertIdentity(snapshot.objects, 52);
    assert.deepEqual(snapshot.objects.slice(0, 50), packed.objects);
    for (const box of snapshot.objects.slice(50)) {
      assert.equal(box.sku, 'XLS-002');
      assert.deepEqual(box.size, {width: 325, height: 220, depth: 260});
      assert.equal(box.weightGrams, 4500);
      assert.equal(box.unplaced, true);
    }
    console.log('PASS invalid CSV and corrupt XLSX rejection, XLSX worksheet selection, conversion and save');

    await json(await api(page, '/library', 'POST', {name: 'Manual test carton', sku: 'MANUAL-001',
      size: {width: 300, height: 200, depth: 200}, weightGrams: 1000, quantity: 1, category: 'Cartons',
      allowedOrientations: ['XYZ', 'ZYX'], stackable: true, fragile: false}), 201);
    await page.reload();
    await expect(rows).toHaveCount(52);
    await button('Add from library').click();
    await page.locator('.library-mini').filter({hasText: 'Manual test carton'}).getByRole('button').click();
    await expect(rows).toHaveCount(53);
    await expect(page.getByRole('heading', {name: 'Object properties'})).toBeVisible();
    await button('Undo').click();
    await expect(rows).toHaveCount(52);
    console.log('PASS existing manual object creation and properties');

    const viewer = await browser.newPage();
    const {email} = await register(viewer);
    assert.equal((await api(page, '/organizations/current/members', 'POST', {email, role: 'VIEWER'})).status(), 201);
    assert.equal((await api(viewer, '/organizations/' + session.activeOrganizationId + '/select', 'POST')).status(), 204);
    await viewer.goto(base + '/studio/' + id);
    await expect(viewer.locator('.object-row')).toHaveCount(52);
    await expect(viewer.getByRole('button', {name: 'Import Excel / CSV', exact: true})).toBeDisabled();
    const {scenario, space, objects, version} = snapshot;
    assert.equal((await api(viewer, '/projects/' + id, 'PUT', {name: snapshot.name, scenario, space, objects: [], version})).status(), 403);
    assert.deepEqual((await json(await api(page, '/projects/' + id))).objects, objects);
    assert.deepEqual(errors, []);
    console.log('PASS VIEWER cannot import or write inventory through the existing API');
    if(process.env.BULK_IMPORT_KEEP_SESSION!=='0') await page.context().storageState({path: artifact('browser-state.json')});
    await writeFile(artifact('results.json'), JSON.stringify({id, snapshot, metrics: second.result.metrics}, null, 2));
  }
} catch (error) {
  await page.screenshot({path: artifact('failure.png')}).catch(() => {});
  throw error;
} finally {
  await browser.close();
}
