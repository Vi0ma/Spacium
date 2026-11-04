import {authenticatedOptions} from './browser-auth.mjs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
const require = createRequire(new URL('../.local/browser/package.json', import.meta.url));
const { chromium, expect: playwrightExpect } = require('@playwright/test');
const expect = playwrightExpect.configure({ timeout: 20000 });
const output = new URL('../.local/validation/', import.meta.url);
const previous = JSON.parse(await readFile(new URL('browser-results.json', output), 'utf8'));
assert.ok(previous.results.every(r => r.status === 'PASS'), 'Run the full browser suite successfully first');
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({...await authenticatedOptions(), viewport: { width: 1600, height: 1000 } });
const results = [];
const expectedSizes = {
  TRUCK: { width: 2400, height: 2600, depth: 6000 },
  PALLET: { width: 1200, height: 1800, depth: 800 },
  CONTAINER: { width: 2350, height: 2390, depth: 5890 },
};
try {
  for (const { id, scenario } of previous.projects) {
    await page.goto(previous.base + '/studio/' + id);
    await expect(page.locator('.object-row')).toHaveCount(2);
    await expect(page.locator('canvas')).toBeVisible();
    const response = await page.request.get(previous.base + '/api/projects/' + id);
    assert.equal(response.status(), 200);
    const project = await response.json();
    assert.equal(project.version, 2);
    assert.equal(project.scenario, scenario);
    assert.deepEqual(project.space, { size: expectedSizes[scenario], maxWeightGrams: 1000000 });
    assert.deepEqual(project.objects[0].position, { x: 800, y: 0, z: 200 });
    assert.equal(project.objects[0].orientation, 'YXZ');
    assert.deepEqual(project.objects.map(b => b.weightGrams), [12000, 85000]);
    await page.getByRole('button', { name: 'Standard carton BOX-600' }).click();
    await expect(page.getByRole('spinbutton', { name: /^X\b/ })).toHaveValue('800');
    await expect(page.getByRole('spinbutton', { name: /^Z\b/ })).toHaveValue('200');
    await expect(page.getByLabel('Orientation', { exact: true })).toHaveValue('YXZ');
    results.push({ scenario, id, status: 'PASS' });
    console.log('PASS persisted project reopened in a new browser context:', scenario, id);
  }
} catch (error) {
  results.push({ status: 'FAIL', error: error.message });
  console.error(error); process.exitCode = 1;
} finally {
  await writeFile(new URL('restart-results.json', output), JSON.stringify({ runAt: new Date().toISOString(), results }, null, 2));
  await browser.close();
}
