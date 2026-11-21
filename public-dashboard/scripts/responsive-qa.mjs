// Local browser regression for populated/empty public views, large names, missing readings, zero,
// every dashboard surface, accessible controls, and site/parameter-safe historical data.
// Run a production dashboard locally, then:
// DASHBOARD_QA_URL=http://127.0.0.1:3121 node public-dashboard/scripts/responsive-qa.mjs
// Requires root @playwright/test and @axe-core/playwright (AXE_MODULE may select an installed module).
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, expect } from '@playwright/test';

const { default: AxeBuilder } = await import(process.env.AXE_MODULE || '@axe-core/playwright');
const base = process.env.DASHBOARD_QA_URL || 'http://127.0.0.1:3121';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname), 'This fixture check requires a local dashboard');
const out = process.env.DASHBOARD_QA_OUT || join(tmpdir(), `pww-responsive-qa-${Date.now()}`);
await mkdir(out, { recursive: true });
const schema = JSON.parse(await readFile(new URL('../../config/arcgis_publication_schema.json', import.meta.url)));
const datasets = { Sites: 'SamplingSites', Observations: 'ApprovedObservations', Latest: 'LatestSiteConditions', Measurements: 'Measurements' };
const times = ['2026-11-01T14:30:00Z', '2026-11-04T14:30:00Z', '2026-11-07T14:30:00Z'].map(Date.parse);
const site = (id, name, code, longitude) => ({ site_id: id, site_name: name, site_code: code, longitude, latitude: 40.79, county: 'Centre County', watershed_name: 'Spring Creek' });
const sites = [
  site('local-1', 'Local QA Spring Creek — Houserville Road Bridge Monitoring Location', 'LOCAL-QA-001', -77.86),
  site('local-2', 'Local QA long watershed monitoring station at a second bridge', 'LOCAL-QA-002', -77.81),
  site('local-3', 'Local QA Missing Measurements Site', 'LOCAL-QA-003', -77.75),
];
const observations = times.map((time, index) => ({ ...sites[0], observation_id: `public-observation-${index}`, collected_at: time, approved_at: time + 10000, published_at: time + 20000, ph: index === 0 ? 0 : 7.2 + index / 10, temp_c: null }));
const fixtures = {
  Sites: sites,
  Observations: observations,
  Latest: [{ ...observations.at(-1), sample_count: 3 }],
  Measurements: times.map((time, index) => ({ site_id: 'local-1', observation_id: `public-observation-${index}`, collected_at: time, parameter_code: 'PH', display_name: 'pH', value: index === 0 ? 0 : 7.2 + index / 10, unit_code: 'pH', qualifier: null })),
};
const viewports = [
  { name: 'desktop', width: 1600, height: 1000 },
  { name: 'laptop', width: 1366, height: 768 },
  { name: 'ipad-landscape', width: 1024, height: 768 },
  { name: 'ipad-portrait', width: 820, height: 1180 },
  { name: 'phone', width: 390, height: 844 },
  { name: 'small-phone', width: 360, height: 640 },
];
const results = [];
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });

async function inspect(page, name) {
  const layout = await page.evaluate(() => ({
    horizontalOverflow: document.documentElement.scrollWidth - innerWidth,
    verticalOverflow: document.documentElement.scrollHeight - innerHeight,
    chartHeight: document.querySelector('.trend-chart')?.getBoundingClientRect().height ?? null,
    clippedControls: [...document.querySelectorAll('button,select,input')].filter(element => {
      const rect = element.getBoundingClientRect(), style = getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden'
        && (rect.left < -1 || rect.right > innerWidth + 1 || rect.top < -1 || rect.bottom > innerHeight + 1);
    }).map(element => element.getAttribute('aria-label') || element.textContent?.trim()),
  }));
  const report = await new AxeBuilder({ page }).analyze();
  const violations = report.violations.filter(violation => ['critical', 'serious'].includes(violation.impact))
    .map(violation => ({ id: violation.id, targets: violation.nodes.map(node => node.target) }));
  await page.screenshot({ path: join(out, `${name}.png`), fullPage: true });
  assert.ok(layout.horizontalOverflow <= 1, `${name}: horizontal overflow`);
  assert.ok(layout.verticalOverflow <= 1, `${name}: application shell exceeds viewport`);
  assert.deepEqual(layout.clippedControls, [], `${name}: controls outside the viewport`);
  assert.deepEqual(violations, [], `${name}: serious/critical accessibility issues`);
  if (layout.chartHeight !== null) assert.ok(layout.chartHeight >= 120, `${name}: chart is too small`);
  return { name, layout, violations };
}

try {
  for (const mode of ['populated', 'empty']) for (const viewport of viewports) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce', hasTouch: viewport.width <= 960 });
    const page = await context.newPage();
    const errors = [];
    const requests = [];
    let failSeries = false;
    page.on('pageerror', error => errors.push(error.message));
    await page.route(/https:\/\/services9\.arcgis\.com\/.+\/Central_PA_Watershed_Public_/, async route => {
      const url = new URL(route.request().url());
      const kind = Object.keys(datasets).find(key => url.pathname.includes(`_Public_${key}/`));
      if (!kind) return route.continue();
      requests.push(kind);
      const fields = schema.layers.find(layer => layer.name === datasets[kind]).fields.filter(field => field.public);
      let body;
      if (url.pathname.endsWith('/FeatureServer')) body = { isView: true, capabilities: 'Query' };
      else if (!url.pathname.endsWith('/query')) body = { objectIdField: 'OBJECTID', capabilities: 'Query', maxRecordCount: 100, fields: [{ name: 'OBJECTID', type: 'esriFieldTypeOID' }, ...fields] };
      else {
        const where = url.searchParams.get('where') || '';
        if (failSeries && kind === 'Measurements' && where.includes("parameter_code='PH'")) return route.fulfill({ status: 503, json: { error: { code: 503 } } });
        // Leave a real loading interval in which a stale export must remain unavailable.
        if (kind === 'Measurements' && where.includes("parameter_code='WATER_TEMP_C'")) await new Promise(resolve => setTimeout(resolve, 250));
        let rows = (mode === 'empty' ? [] : fixtures[kind]).map((row, index) => ({ OBJECTID: index + 1, ...Object.fromEntries(fields.map(field => [field.name, row[field.name] ?? null])) }));
        for (const field of ['site_id', 'parameter_code']) {
          const value = new RegExp(`${field}='([^']+)'`).exec(where)?.[1];
          if (value) rows = rows.filter(row => row[field] === value);
        }
        body = url.searchParams.has('returnIdsOnly') ? { objectIds: rows.map(row => row.OBJECTID) }
          : { features: rows.filter(row => (url.searchParams.get('objectIds') || '').split(',').map(Number).includes(row.OBJECTID)).map(attributes => ({ attributes })) };
      }
      await route.fulfill({ json: body });
    });
    try {
      await page.goto(`${base}/dashboard`);
      await page.waitForSelector('.dashboard-shell[data-source-connected="true"]', { timeout: 30000 });
      const compact = viewport.width <= 960;
      if (mode === 'empty') {
        if (compact) await page.getByRole('button', { name: 'Data', exact: true }).click();
        await expect(page.getByRole('heading', { name: 'No readings published yet' })).toBeVisible();
        results.push(await inspect(page, `${mode}-${viewport.name}`));
      } else {
        if (compact) await page.getByRole('button', { name: 'Sites', exact: true }).click();
        await page.locator('.site-row').first().click();
        await expect(page.getByRole('region', { name: 'Latest water quality readings' })).toBeVisible();
        await page.getByRole('region', { name: 'Latest water quality readings' }).focus();
        await expect(page.getByRole('region', { name: 'Latest water quality readings' })).toBeFocused();
        if (compact) results.push(await inspect(page, `${mode}-${viewport.name}-readings`));
        if (compact) await page.getByRole('button', { name: 'Time series', exact: true }).click();
        const parameter = page.locator('select[aria-label="Water quality parameter"]');
        await parameter.selectOption('ph');
        await expect(page.locator('.chart-point')).toHaveCount(3);
        await page.locator('.chart-point').first().click();
        await expect(page.locator('.chart-tooltip-value')).toContainText('0.00');
        results.push(await inspect(page, `${mode}-${viewport.name}-series`));
        await parameter.selectOption('waterTemperature');
        await expect(page.locator('.export-button')).toHaveCount(0);
        await expect(page.getByText('No water temperature measurements in this range')).toBeVisible();
        if (viewport.name === 'desktop') {
          const map = await page.$('arcgis-map');
          const siteRequests = requests.filter(kind => kind === 'Sites' || kind === 'Latest').length;
          failSeries = true;
          await parameter.selectOption('ph');
          await expect(page.getByText('Readings over time could not be loaded.')).toBeVisible({ timeout: 15000 });
          failSeries = false;
          await page.locator('.trend-panel').getByRole('button', { name: 'Try again' }).click();
          await expect(page.locator('.chart-point')).toHaveCount(3);
          assert.equal(requests.filter(kind => kind === 'Sites' || kind === 'Latest').length, siteRequests, 'Chart retry must not reload the monitoring network');
          assert.equal(await map.evaluate(node => node === document.querySelector('arcgis-map')), true, 'Chart retry must preserve the map');
          results.push({ name: 'series-retry-preserves-network-and-map', status: 'PASS' });
        }
      }
      assert.deepEqual(errors, [], `${mode}/${viewport.name}: browser exceptions`);
      console.log(`PASS ${mode}/${viewport.name}`);
    } catch (error) {
      await page.screenshot({ path: join(out, `FAILED-${mode}-${viewport.name}.png`), fullPage: true }).catch(() => {});
      results.push({ name: `${mode}/${viewport.name}`, status: 'FAIL', error: error.message });
      throw error;
    } finally { await context.close(); }
  }
} finally {
  await writeFile(join(out, 'report.json'), JSON.stringify({ scope: 'LOCAL production dashboard with request-intercepted synthetic public views; not real observations or physical-device proof', results }, null, 2));
  console.log(`Responsive QA evidence: ${out}`);
  await browser.close();
}
