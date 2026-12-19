import {authenticatedOptions} from './browser-auth.mjs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { PerspectiveCamera, Vector3 } from '../frontend/node_modules/three/build/three.module.js';

// Isolated test tooling, installed with the browser-install Compose service.
const require = createRequire(new URL('../.local/browser/package.json', import.meta.url));
const { chromium, expect: playwrightExpect } = require('@playwright/test');
const expect = playwrightExpect.configure({ timeout: 20000 });
const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
const output = new URL('../.local/validation/', import.meta.url);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true,
  args: ['--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({...await authenticatedOptions(), viewport: { width: 1600, height: 1000 } });
page.setDefaultTimeout(20000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const results = [];
const projects = [];
const stamp = Date.now();
const field = name => page.getByRole('spinbutton', { name: new RegExp(`^${name}\\b`) });
const saveButton = () => page.getByRole('button', { name: 'Save project', exact: true });
async function json(path) {
  const response = await page.request.get(base + '/api' + path);
  assert.equal(response.status(), 200, await response.text());
  return response.json();
}
async function check(name, fn) {
  try { await fn(); results.push({ name, status: 'PASS' }); console.log('PASS', name); }
  catch (error) {
    results.push({ name, status: 'FAIL', error: error.message });
    await page.screenshot({ path: new URL('failure.png', output).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true }).catch(() => {});
    throw error;
  }
}
async function save() {
  await expect(saveButton()).toBeEnabled();
  const response = page.waitForResponse(r => r.url().includes('/api/projects/') && r.request().method() === 'PUT');
  await saveButton().click();
  const saved = await response;
  assert.equal(saved.status(), 200, await saved.text());
  await expect(page.getByText('Saved to database', { exact: false })).toBeVisible();
  return saved.json();
}
async function add(name) {
  await page.getByRole('button', { name: 'Library', exact: true }).click();
  await page.locator('.library-mini').filter({ has: page.getByText(name, { exact: true }) }).getByRole('button').click();
  await expect(page.getByRole('heading', { name: 'Object properties' })).toBeVisible();
}
function projectScreen(size, point, bounds) {
  const extent = Math.max(size.width, size.height, size.depth) / 1000;
  const camera = new PerspectiveCamera(42, bounds.width / bounds.height, .01, Math.max(100, extent * 10));
  camera.position.set(extent * 1.4, extent * 1.1, extent * 1.6);
  camera.lookAt(size.width / 2000, size.height / 2000, size.depth / 2000);
  camera.updateMatrixWorld();
  const p = new Vector3(...point).project(camera);
  return { x: bounds.x + (p.x + 1) * bounds.width / 2, y: bounds.y + (1 - p.y) * bounds.height / 2, camera };
}

try {
  await check('Dashboard loads actual projects through the Vite API proxy', async () => {
    await page.goto(base);
    await expect(page.getByRole('heading', { name: 'Your workspace, in perspective.' })).toBeVisible();
    const saved = await json('/projects');
    assert.ok(saved.some(p => p.id === '30000000-0000-4000-8000-000000000001'));
    await expect(page.locator('.stat').filter({ hasText: 'Total projects' }).locator('strong')).toHaveText(String(saved.length));
  });
  await check('Object library: manually create a reusable object type', async () => {
    await page.locator('nav').getByRole('link', { name: 'Object Library', exact: true }).click();
    await page.getByRole('button', { name: 'Create Basic Object' }).click();
    await page.getByLabel('Name', { exact: true }).fill(`M1 test carton ${stamp}`);
    await page.getByLabel('SKU / reference', { exact: true }).fill(`QA-${stamp}`);
    await field('Width').fill('300'); await field('Height').fill('200'); await field('Depth').fill('250');
    await field('Weight').fill('750');
    const created = page.waitForResponse(r => r.url().endsWith('/api/library') && r.request().method() === 'POST');
    await page.getByRole('button', { name: 'Save object type', exact: true }).click();
    assert.equal((await created).status(), 201);
    await expect(page.getByRole('heading', { name: `M1 test carton ${stamp}`, exact: true })).toBeVisible();
  });

  for (const scenario of [
    { id: 'TRUCK', label: 'Truck Loading', size: { width: 2400, height: 2600, depth: 6000 } },
    { id: 'PALLET', label: 'Pallet Optimization', size: { width: 1200, height: 1800, depth: 800 } },
    { id: 'CONTAINER', label: 'Container Loading', size: { width: 2350, height: 2390, depth: 5890 } },
  ]) {
    let name = `M1 validation ${scenario.id} ${stamp}`;
    let id;
    let snapshot;
    await check(`${scenario.id}: create and configure project in the UI`, async () => {
      await page.goto(base + '/projects/new');
      await page.getByLabel('Project name', { exact: true }).fill(name);
      await page.getByRole('button', { name: new RegExp(scenario.label) }).click();
      for (const [axis, value] of Object.entries(scenario.size)) await field(axis[0].toUpperCase() + axis.slice(1)).fill(String(value));
      await field('Maximum loaded weight').fill('1000000');
      await page.getByRole('button', { name: 'Create & open studio' }).click();
      await expect(page).toHaveURL(/\/studio\/[0-9a-f-]+$/);
      id = page.url().split('/').at(-1);
      projects.push({ id, scenario: scenario.id });
      await expect(page.locator('canvas')).toBeVisible();
      const loaded = await json('/projects/' + id);
      assert.deepEqual(loaded.space, { size: scenario.size, maxWeightGrams: 1000000 });
    });
    await check(`${scenario.id}: add different objects, move and rotate`, async () => {
      await add('Standard carton');
      await page.getByLabel('Orientation', { exact: true }).selectOption('YXZ');
      await field('X').fill('800');
      await field('Z').fill('100');
      await add('Heavy crate');
      await expect(page.locator('.validation')).toContainText('Geometry checks passed');
      await expect(saveButton()).toBeEnabled();
      await page.getByRole('button', { name: 'Standard carton BOX-600' }).click();
      await expect(field('X')).toHaveValue('800');
      await expect(page.getByLabel('Orientation', { exact: true })).toHaveValue('YXZ');
    });
    if (scenario.id === 'TRUCK') {
      await check('Unsaved edits: navigation warning keeps the current arrangement', async () => {
        await page.getByRole('link', { name: 'Projects', exact: true }).click();
        await expect(page.getByText('You have unsaved changes.', { exact: true })).toBeVisible();
        await page.getByRole('button', { name: 'Keep editing', exact: true }).click();
        await expect(page.locator('.object-row')).toHaveCount(2);
      });
      await check('3D: WebGL rendering, canvas selection, orbit, zoom and gizmo movement', async () => {
        assert.equal(await page.locator('canvas').evaluate(canvas => !!canvas.getContext('webgl2')), true);
        await page.getByRole('button', { name: 'Edit space configuration' }).click();
        await page.getByRole('button', { name: 'Reset camera', exact: true }).click();
        const canvas = page.locator('canvas');
        await expect.poll(() => canvas.evaluate(c => c.width > 300 && c.height > 300)).toBe(true);
        await canvas.screenshot(); // Wait for a stable, resized frame before projecting a pointer target.
        let bounds = await canvas.boundingBox();
        const target = projectScreen(scenario.size, [1, .3, .3], bounds);
        await page.mouse.click(target.x, target.y);
        await expect(page.getByLabel('Object name', { exact: true })).toHaveValue('Standard carton');
        const moveTool=page.getByRole('button', { name: 'Toggle move controls' });
        if(!(await moveTool.getAttribute('class'))?.includes('active'))await moveTool.click();
        await page.waitForTimeout(350);
        await canvas.screenshot();
        bounds = await canvas.boundingBox();
        const distance = target.camera.position.distanceTo(new Vector3(1, .3, .3));
        const factor = distance * Math.min(1.9 * Math.tan(Math.PI * 42 / 360), 7) * 1.15 / 7;
        const handle = projectScreen(scenario.size, [1 + .8 * factor, .3, .3], bounds);
        await page.mouse.move(handle.x, handle.y);
        await page.mouse.down();
        await page.mouse.move(handle.x + 30, handle.y, { steps: 10 });
        await page.mouse.up();
        await expect(field('X')).not.toHaveValue('800');
        await field('X').fill('800'); await field('Y').fill('0'); await field('Z').fill('100');
        await page.getByRole('button', { name: 'Toggle move controls' }).click();
        const before = await canvas.screenshot();
        bounds = await canvas.boundingBox();
        await page.mouse.move(bounds.x + 80, bounds.y + 80);
        await page.mouse.down();
        await page.mouse.move(bounds.x + 180, bounds.y + 120, { steps: 10 });
        await page.mouse.up();
        const afterOrbit = await canvas.screenshot();
        assert.notDeepEqual(afterOrbit, before, 'Orbit must change the rendered view');
        await page.mouse.wheel(0, -350);
        const afterZoom = await canvas.screenshot();
        assert.notDeepEqual(afterZoom, afterOrbit, 'Zoom must change the rendered view');
        await page.getByRole('button', { name: 'Toggle grid' }).click();
        await page.getByRole('button', { name: 'XYZ', exact: true }).click();
        await page.getByRole('button', { name: 'Reset camera', exact: true }).click();
      });
    }
    await check(`${scenario.id}: collisions and boundaries prevent saving`, async () => {
      await page.getByRole('button', { name: 'Standard carton BOX-600' }).click();
      await field('X').fill('0');
      await expect(page.locator('.validation')).toContainText('overlaps');
      await expect(saveButton()).toBeDisabled();
      await field('X').fill(String(scenario.size.width));
      await expect(page.locator('.validation')).toContainText('outside the space');
      await expect(saveButton()).toBeDisabled();
      await field('X').fill('800');
      await expect(page.locator('.validation')).toContainText('Geometry checks passed');
      await page.getByRole('button', { name: 'Edit space configuration' }).click();
      await field('Maximum loaded weight').fill('1');
      await expect(page.locator('.validation')).toContainText('Total weight exceeds capacity');
      await expect(saveButton()).toBeDisabled();
      await field('Maximum loaded weight').fill('1000000');
    });
    await check(`${scenario.id}: PostgreSQL save, full refresh and reopen preserve geometry`, async () => {
      snapshot = await save();
      assert.equal(snapshot.objects.length, 2);
      assert.deepEqual(snapshot.objects.map(b => b.weightGrams), [12000, 85000]);
      assert.deepEqual(snapshot.objects[0].position, { x: 800, y: 0, z: 100 });
      assert.equal(snapshot.objects[0].orientation, 'YXZ');
      await page.reload();
      await expect(page.getByLabel('Project name', { exact: true })).toHaveValue(name);
      await expect(page.locator('.object-row')).toHaveCount(2);
      assert.deepEqual(await json('/projects/' + id), snapshot);
      await page.getByRole('link', { name: 'Projects', exact: true }).click();
      await page.getByRole('link', { name, exact: true }).click();
      await page.getByRole('button', { name: 'Standard carton BOX-600' }).click();
      await expect(field('X')).toHaveValue('800');
      await expect(field('Z')).toHaveValue('100');
      await expect(page.getByLabel('Orientation', { exact: true })).toHaveValue('YXZ');
      await expect(page.locator('canvas')).toBeVisible();
    });
    await check(`${scenario.id}: edit existing project and save again`, async () => {
      name += ' revised';
      await page.getByLabel('Project name', { exact: true }).fill(name);
      await field('Z').fill('200');
      const revised = await save();
      assert.ok(revised.version > snapshot.version);
      snapshot = revised;
      await page.reload();
      await expect(page.getByLabel('Project name', { exact: true })).toHaveValue(name);
      await page.getByRole('button', { name: 'Standard carton BOX-600' }).click();
      await expect(field('Z')).toHaveValue('200');
      assert.deepEqual(await json('/projects/' + id), snapshot);
      await page.screenshot({ path: new URL(`${scenario.id.toLowerCase()}-saved.png`, output).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true });
    });
    await check(`${scenario.id}: duplicate, cancel deletion, then delete the test copy`, async () => {
      await page.getByRole('link', { name: 'Projects', exact: true }).click();
      const response = page.waitForResponse(r => r.url().endsWith('/duplicate') && r.request().method() === 'POST');
      await page.getByRole('button', { name: 'Duplicate ' + name, exact: true }).click();
      const copiedResponse = await response;
      assert.equal(copiedResponse.status(), 201);
      const copy = await copiedResponse.json();
      assert.notEqual(copy.id, id);
      assert.deepEqual(copy.objects, snapshot.objects);
      const card = page.locator('.project-card').filter({ has: page.getByRole('link', { name: copy.name, exact: true }) });
      await card.getByRole('button', { name: 'Delete ' + copy.name, exact: true }).click();
      await card.getByRole('button', { name: 'Cancel', exact: true }).click();
      assert.equal((await page.request.get(base + '/api/projects/' + copy.id)).status(), 200);
      await card.getByRole('button', { name: 'Delete ' + copy.name, exact: true }).click();
      const deletion = page.waitForResponse(r => r.url().endsWith('/projects/' + copy.id) && r.request().method() === 'DELETE');
      await card.getByRole('button', { name: 'Delete project', exact: true }).click();
      assert.equal((await deletion).status(), 204);
      await expect(card).toHaveCount(0);
      assert.equal((await page.request.get(base + '/api/projects/' + copy.id)).status(), 404);
    });
  }

  await check('API independently rejects invalid bounds, overlap, weight, orientation and stale writes', async () => {
    const saved = await json('/projects/' + projects[0].id);
    const { name, scenario, space, objects, version } = saved;
    const body = { name, scenario, space, objects, version };
    const variants = [
      d => { d.objects[0].position.x = d.space.size.width; },
      d => { d.objects[0].position = { ...d.objects[1].position }; },
      d => { d.space.maxWeightGrams = 1; },
      d => { d.objects[0].allowedOrientations = ['XYZ']; },
    ];
    for (const change of variants) {
      const invalid = structuredClone(body); change(invalid);
      const response = await page.request.put(base + '/api/projects/' + saved.id, { data: invalid });
      assert.equal(response.status(), 422, await response.text());
      assert.deepEqual(await json('/projects/' + saved.id), saved);
    }
    const stale = await page.request.put(base + '/api/projects/' + saved.id, { data: { ...body, version: version - 1 } });
    assert.equal(stale.status(), 409);
  });
  await check('No unhandled browser errors during the full workflow', async () => assert.deepEqual(errors, []));
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await writeFile(new URL('browser-results.json', output), JSON.stringify({ runAt: new Date().toISOString(), base, projects, results, pageErrors: errors }, null, 2));
  await browser.close();
  console.log(`${results.filter(r => r.status === 'PASS').length} PASS; ${results.filter(r => r.status === 'FAIL').length} FAIL`);
}
