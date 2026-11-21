// Continues the actual iOS laboratory UI fixture through QC and a LOCAL publication substitute.
// No live observations, roles, publication settings or ArcGIS services are written.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { publishApprovedSubmission } from '../../publication/orchestrator.mjs';
import { buildPublicationBundle } from '../../publication/transform.mjs';
import { ArcgisDashboardDataSource } from '../../public-dashboard/lib/data/ArcgisDashboardDataSource.ts';
import { productionArcgisViews } from '../../public-dashboard/lib/data/productionResources.ts';

assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080', 'Local Firestore is required');
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099', 'Local Auth is required');
assert.notEqual(process.env.ENABLE_ARCGIS_PUBLICATION_FUNCTION, 'true', 'The live publisher must remain disabled');
const qcUrl = process.env.QC_QA_URL ?? 'http://127.0.0.1:3109';
const dashboardUrl = process.env.DASHBOARD_QA_URL ?? 'http://127.0.0.1:3110';
for (const url of [qcUrl, dashboardUrl]) {
  assert.ok(['127.0.0.1', 'localhost'].includes(new URL(url).hostname), 'Only local websites are permitted');
}
const modulePath = process.env.QA_NODE_MODULES;
const load = name => import(modulePath ? pathToFileURL(join(modulePath, name, 'index.mjs')).href : name);
const { chromium, expect } = await load('@playwright/test');
const schema = JSON.parse(await readFile(new URL('../../config/arcgis_publication_schema.json', import.meta.url)));
const out = process.env.HAPPY_PATH_OUT ?? join(tmpdir(), `pww-happy-path-${Date.now()}`);
await mkdir(out, { recursive: true });
const checks = [];
async function check(name, operation) {
  try { await operation(); checks.push({ name, status: 'PASS' }); console.log(`PASS ${name}`); }
  catch (error) { checks.push({ name, status: 'FAIL', error: error.message }); throw error; }
}

// A deliberately local ArcGIS substitute implements the real publisher's interface. Its read side
// exposes the exact configured public fields, so the real dashboard adapter still inspects schemas.
const rows = { sites: [], observations: [], measurements: [], latest: [] };
const localArcgis = {
  async ensureSite(feature) { rows.sites = [feature]; return { created: true, objectId: 1 }; },
  async ensureObservation(feature) { rows.observations = [feature]; return { created: true, objectId: 1 }; },
  async ensureMeasurements(_revisionId, features) { rows.measurements = features; return { created: features.length }; },
  async refreshLatestForSite(siteFeature, buildLatest) {
    rows.latest = [buildLatest({ siteFeature, latestObservationFeature: rows.observations[0], sampleCount: 1 })];
    return { objectId: 1 };
  },
};
const datasetNames = { sites: 'SamplingSites', observations: 'ApprovedObservations', measurements: 'Measurements', latest: 'LatestSiteConditions' };
const publicLayers = Object.fromEntries(Object.entries(datasetNames).map(([key, name]) => {
  const layer = schema.layers.find(layer => layer.name === name);
  assert.ok(layer, `Missing schema ${name}`);
  return [key, layer.fields.filter(field => field.public)];
}));
function publicReply(input) {
  const url = new URL(input);
  const kind = Object.keys(rows).find(key => url.href.startsWith(productionArcgisViews[key].replace(/\/0$/, '')));
  assert.ok(kind, 'Unexpected monitoring endpoint');
  assert.equal(url.searchParams.has('token'), false);
  if (url.pathname.endsWith('/FeatureServer')) return { isView: true, capabilities: 'Query' };
  if (!url.pathname.endsWith('/query')) return {
    objectIdField: 'OBJECTID', maxRecordCount: 100, capabilities: 'Query',
    fields: [{ name: 'OBJECTID', type: 'esriFieldTypeOID' }, ...publicLayers[kind]],
  };
  const records = rows[kind].map((feature, index) => ({ OBJECTID: index + 1,
    ...Object.fromEntries(publicLayers[kind].map(field => [field.name, feature.attributes[field.name] ?? null])),
  }));
  const where = url.searchParams.get('where') ?? '';
  const matches = records.filter(record => ['site_id', 'parameter_code'].every(field => {
    const value = new RegExp(`${field}='((?:''|[^'])*)'`).exec(where)?.[1]?.replaceAll("''", "'");
    return value === undefined || record[field] === value;
  }));
  if (url.searchParams.get('returnIdsOnly') === 'true') return { objectIds: matches.map(row => row.OBJECTID) };
  const ids = (url.searchParams.get('objectIds') ?? '').split(',').map(Number);
  return { features: matches.filter(row => ids.includes(row.OBJECTID)).map(attributes => ({ attributes })) };
}

const app = initializeApp({ projectId: 'central-pa-watershed-dev' }, `happy-path-${randomUUID()}`);
const db = getFirestore(app), auth = getAuth(app);
let reviewerUid, siteRef, originalSite, browser, qcPage, publicPage;
try {
  let observation;
  await check('Use the laboratory observation actually submitted by the iOS UI test', async () => {
    const pending = await db.collection('submissions').where('status', '==', 'PENDING_REVIEW').get();
    for (const candidate of pending.docs) {
      const submission = candidate.data();
      const revisionRef = candidate.ref.collection('revisions').doc(submission.current_revision_id);
      const [revision, measurements] = await Promise.all([revisionRef.get(), revisionRef.collection('measurements').get()]);
      if (measurements.docs.some(doc => doc.data().method_name === 'Ion chromatography — emulator fixture')) {
        const collector = await auth.getUser(submission.collector_user_id);
        assert.match(collector.email, /^lab-[a-f0-9]+@example\.test$/);
        observation = { ref: candidate.ref, submission, revisionRef, revision: revision.data(), measurements: measurements.docs.map(doc => doc.data()) };
        break;
      }
    }
    assert.ok(observation, 'Run scripts/dev.sh happy-path so the native UI creates the fixture first');
    assert.equal(observation.revision.temp_c ?? null, null);
    assert.equal(observation.measurements.length, 1);
    assert.equal(observation.measurements[0].value, 12.5);
    assert.equal(observation.measurements[0].analysis_stage, 'LAB');
    assert.ok(observation.measurements[0].analyzed_at.toMillis() >= observation.revision.collected_at.toMillis());
  });
  siteRef = db.collection('siteCatalog').doc(observation.submission.site_id);
  originalSite = (await siteRef.get()).data();
  const password = `Local-${randomUUID()}!`;
  const email = `happy-reviewer-${randomUUID()}@example.test`;
  const reviewer = await auth.createUser({ email, password, emailVerified: true, displayName: 'Local workflow reviewer' });
  reviewerUid = reviewer.uid;
  await auth.setCustomUserClaims(reviewerUid, { role: 'QC_REVIEWER' });
  await db.collection('users').doc(reviewerUid).set({ role: 'QC_REVIEWER', active: true, display_name: reviewer.displayName });
  const browserPath = process.env.CHROMIUM_PATH;
  if (browserPath && !existsSync(browserPath)) console.log('Configured browser path is unavailable; using the Playwright-installed browser.');
  browser = await chromium.launch({ headless: true, executablePath: browserPath && existsSync(browserPath) ? browserPath : undefined });
  qcPage = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await check('Reviewer inspects native analysis provenance and records approval in the QC browser', async () => {
    await qcPage.goto(`${qcUrl}/review/${observation.ref.id}`);
    await qcPage.getByLabel('Email', { exact: true }).fill(email);
    await qcPage.getByLabel('Password', { exact: true }).fill(password);
    await qcPage.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(qcPage.getByRole('heading', { name: originalSite.site_name_display, exact: true })).toBeVisible({ timeout: 20000 });
    await expect(qcPage.getByText('Ion chromatography — emulator fixture', { exact: true })).toBeVisible();
    await expect(qcPage.getByText('Laboratory analysis', { exact: true })).toBeVisible();
    await qcPage.locator('[data-decision="APPROVE"]').click();
    await qcPage.getByRole('button', { name: 'Approve submission', exact: true }).click();
    await expect(qcPage.getByText('Approved, not yet published. Public release is a separate step.', { exact: false })).toBeVisible();
    await qcPage.getByRole('link', { name: 'View the reviewed record' }).click();
    await expect(qcPage.getByText('Approved, not yet published.', { exact: true })).toBeVisible();
    const approved = (await observation.ref.get()).data();
    assert.equal(approved.status, 'APPROVED');
    assert.equal(approved.reviewed_revision_id, observation.revision.revision_id);
    assert.equal(approved.reviewer_user_id, reviewerUid);
    assert.notEqual(approved.reviewer_user_id, approved.collector_user_id);
    await qcPage.screenshot({ path: join(out, 'qc-approved-local.png'), fullPage: true });
  });
  await check('Publisher refuses the uncleared TEST site before any ArcGIS write', async () => {
    const submission = (await observation.ref.get()).data();
    assert.throws(() => buildPublicationBundle({ submission, revision: observation.revision, measurements: observation.measurements, site: originalSite }), /not cleared/);
    assert.equal(rows.observations.length, 0);
  });
  await check('Local publisher preserves the approved native revision and is idempotent on retry', async () => {
    // Simulate clearance exclusively inside the emulator; no test site or fixture is released publicly.
    await siteRef.update({ site_code: 'LOCAL-QA-001', site_name_public: 'Local workflow fixture', publication_approved: true });
    const args = { db, Timestamp, submissionId: observation.ref.id, approvedRevisionId: observation.revision.revision_id, arcgis: localArcgis };
    const result = await publishApprovedSubmission(args);
    assert.equal(result.status, 'PUBLISHED');
    assert.equal((await publishApprovedSubmission(args)).idempotent, true);
    assert.equal(rows.observations.length, 1);
    assert.equal(rows.measurements.length, 1);
    assert.deepEqual((await observation.revisionRef.get()).data(), observation.revision);
    assert.deepEqual((await observation.revisionRef.collection('measurements').get()).docs.map(doc => doc.data()), observation.measurements);
    await qcPage.reload();
    await expect(qcPage.getByText('Publication completed.', { exact: true })).toBeVisible();
  });
  await check('Real public adapter retains value, units, collection instant and opaque observation lineage', async () => {
    const source = new ArcgisDashboardDataSource(productionArcgisViews, async (input, options) => {
      assert.equal(options.credentials, 'omit');
      return new Response(JSON.stringify(publicReply(input)));
    });
    const sites = await source.listSites();
    assert.equal(sites.length, 1);
    const series = await source.getObservationSeries(sites[0].id, 'chloride');
    assert.equal(series.length, 1);
    assert.equal(series[0].value, 12.5);
    assert.equal(series[0].unit, 'mg/L');
    assert.equal(series[0].observedAt, observation.revision.collected_at.toDate().toISOString());
    assert.match(series[0].observationId, /^[a-f0-9]{64}$/);
    const text = JSON.stringify(Object.values(productionArcgisViews).map(url => publicReply(`${url}/query?objectIds=1`)));
    for (const forbidden of ['data_collected_by', 'collector_user_id', 'source_revision_id', 'method_name', 'field_notes_original', 'reviewer_user_id']) assert.equal(text.includes(`"${forbidden}"`), false);
  });
  publicPage = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', acceptDownloads: true });
  await publicPage.route(/https:\/\/services9\.arcgis\.com\/6EuFgO4fLTqfNOhu\/arcgis\/rest\/services\/Central_PA_Watershed_Public_/, route => route.fulfill({ json: publicReply(route.request().url()) }));
  await check('Dashboard renders the locally published reading and downloads traceable public CSV', async () => {
    await publicPage.goto(`${dashboardUrl}/dashboard`);
    await expect(publicPage.locator('.site-row').filter({ hasText: 'Local workflow fixture' })).toBeVisible({ timeout: 30000 });
    await publicPage.locator('.site-row').filter({ hasText: 'Local workflow fixture' }).click();
    await publicPage.locator('select[aria-label="Water quality parameter"]').selectOption('chloride');
    await expect(publicPage.locator('.export-button')).toBeVisible({ timeout: 20000 });
    const downloading = publicPage.waitForEvent('download');
    await publicPage.locator('.export-button').click();
    const download = await downloading;
    const csvPath = join(out, 'local-approved-reading.csv');
    await download.saveAs(csvPath);
    const csv = await readFile(csvPath, 'utf8');
    assert.match(csv, /^"site_id","site_code","site_name","observation_id"/);
    assert.ok(csv.includes(`"${observation.submission.site_id}","LOCAL-QA-001"`));
    assert.ok(csv.includes(`"${rows.observations[0].attributes.observation_id}"`));
    assert.ok(csv.includes('"12.5","mg/L"'));
    assert.equal(csv.includes('Taylor Reed'), false);
    assert.equal(csv.includes(observation.revision.revision_id), false);
  });
  await check('Filtering to zero and back preserves the actual ArcGIS view and zoom', async () => {
    await publicPage.waitForFunction(() => document.querySelector('.map-frame')?.dataset.mapPhase === 'ready', null, { timeout: 60000 });
    const map = await publicPage.$('arcgis-map');
    await map.evaluate(async node => { await node.goTo({ center: [-77.86, 40.79], zoom: 10 }, { duration: 0 }); });
    const zoom = await map.evaluate(node => node.zoom);
    const search = publicPage.getByRole('searchbox');
    await search.fill('No such monitoring site');
    await expect(publicPage.locator('.site-row')).toHaveCount(0);
    await expect(publicPage.getByRole('button', { name: 'CSV', exact: false })).toHaveCount(0);
    assert.equal(await map.evaluate(node => node === document.querySelector('arcgis-map')), true);
    await expect.poll(() => map.evaluate(async node => node.map.layers.find(layer => layer.title === 'Monitoring sites').queryFeatureCount())).toBe(0);
    await search.fill('');
    await expect(publicPage.locator('.site-row')).toHaveCount(1);
    await expect.poll(() => map.evaluate(async node => node.map.layers.find(layer => layer.title === 'Monitoring sites').queryFeatureCount())).toBe(1);
    assert.equal(await map.evaluate(node => node === document.querySelector('arcgis-map')), true);
    assert.equal(await map.evaluate(node => node.zoom), zoom);
    await publicPage.evaluate(() => {
      const banner = document.createElement('div');
      banner.textContent = 'LOCAL WORKFLOW TEST — synthetic data; ArcGIS responses intercepted';
      banner.style.cssText = 'position:fixed;bottom:0;left:0;right:0;background:#fff4bd;color:#17211e;padding:12px;z-index:99999;text-align:center';
      document.body.append(banner);
    });
    await publicPage.screenshot({ path: join(out, 'dashboard-filtered-local.png'), fullPage: true });
  });
} catch (error) {
  await qcPage?.screenshot({ path: join(out, 'failure-qc.png'), fullPage: true }).catch(() => {});
  await publicPage?.screenshot({ path: join(out, 'failure-dashboard.png'), fullPage: true }).catch(() => {});
  throw error;
} finally {
  await writeFile(join(out, 'report.json'), JSON.stringify({ scope: 'LOCAL: iOS simulator, Firebase emulators, local ArcGIS substitute and intercepted public views. Not live acceptance.', checks }, null, 2));
  console.log(`Local workflow evidence: ${out}`);
  await browser?.close();
  if (siteRef && originalSite) await siteRef.set(originalSite);
  if (reviewerUid) {
    await db.collection('users').doc(reviewerUid).delete();
    await auth.deleteUser(reviewerUid);
  }
  await deleteApp(app);
}
