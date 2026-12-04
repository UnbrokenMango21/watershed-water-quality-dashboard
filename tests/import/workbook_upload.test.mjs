import test from 'node:test';
import assert from 'node:assert/strict';
import { runWorkbookImport, IMPORT_COLLECTOR_ID } from '../../profile/workbook_import.mjs';

const csv = 'Site ID,Site Name,Date,Temp_C,pH\n1,Test Creek,2025-03-11,8.5,7.4\n1,Test Creek,2025-04-01,10.1,7.6\n2,Unknown Run,2025-04-01,9.0,7.1\n';
const site = { site_id: 'site-x-01', site_code: 'X-01', site_name_display: 'Test Creek', site_name_public: 'Sampling Site X', county: 'Centre', watershed_name: 'Spring Creek', latitude: 40.8, longitude: -77.86, site_tolerance_m: 30, active: true };

function fakes({ role = 'QC_REVIEWER', active = true } = {}) {
  const doc = (data, id) => ({ id, exists: Boolean(data), data: () => data, get: (k) => data?.[k] });
  const db = {
    collection: (name) => ({
      doc: (id) => ({ get: async () => doc(name === 'users' ? { active, role } : undefined, id) }),
      where: () => ({ get: async () => ({ docs: name === 'siteCatalog' ? [doc(site, site.site_id)] : [] }) }),
    }),
    getAll: async (...refs) => refs.map(() => doc(undefined)),
  };
  const auth = { getUser: async (uid) => ({ uid, email: 'r@example.edu', emailVerified: true, disabled: false, customClaims: { role } }) };
  return { db, auth };
}
const base = (mode, extra = {}) => ({ mode, fileName: 'lab.csv', fileBase64: Buffer.from(csv).toString('base64'), ...extra });

test('only active reviewers can use the upload', async () => {
  const { db, auth } = fakes({ role: 'COLLECTOR' });
  await assert.rejects(runWorkbookImport({ db, auth, uid: 'u1', data: base('inspect') }), /reviewers and administrators/);
});

test('inspect reports columns and the distinct workbook sites with a suggestion, writing nothing', async () => {
  const { db, auth } = fakes();
  const r = await runWorkbookImport({ db, auth, uid: 'u1', data: base('inspect') });
  assert.equal(r.sheet, 'CSV');
  assert.deepEqual(r.workbookSites.map((s) => [s.workbookId, s.workbookName, s.rows, s.suggestion]), [['1', 'Test Creek', 2, 'site-x-01'], ['2', 'Unknown Run', 1, null]]);
  assert.ok(r.columns.some((c) => c.field === 'water_temp_c'));
});

test('check blocks the whole import while any row has an unmapped site', async () => {
  const { db, auth } = fakes();
  const siteMap = { '1|test creek': 'site-x-01' };
  const r = await runWorkbookImport({ db, auth, uid: 'u1', data: base('check', { basis: { nitrate: 'mg-no3-l', phosphate: 'mg-po4-l' }, siteMap }) });
  assert.equal(r.errorCount, 1);
  assert.match(r.errors[0], /Unknown Run|"2"/);
  await assert.rejects(runWorkbookImport({ db, auth, uid: 'u1', data: base('apply', { basis: { nitrate: 'mg-no3-l', phosphate: 'mg-po4-l' }, siteMap }) }), /Every row must pass/);
});

test('one workbook site ID cannot point at two catalog sites', async () => {
  const { db, auth } = fakes();
  const csv2 = 'Site ID,Site Name,Date,Temp_C\n1,Test Creek,2025-03-11,8.5\n1,Test Ck,2025-04-01,9\n';
  const data = { mode: 'check', fileName: 'x.csv', fileBase64: Buffer.from(csv2).toString('base64'), basis: { nitrate: 'mg-n-l', phosphate: 'mg-p-l' }, siteMap: { '1|test creek': 'site-x-01', '1|test ck': 'missing-site' } };
  await assert.rejects(runWorkbookImport({ db, auth, uid: 'u1', data }), /not an active catalog site/);
});

test('rows are attributed to the import, not to the reviewer', () => {
  assert.equal(IMPORT_COLLECTOR_ID, 'import:supervisor-workbook');
});
