#!/usr/bin/env node
// Supervisor workbook import: CSV/XLSX rows -> the same submissions the field apps create.
//
// Default is a dry run that writes nothing and prints every problem. Writing needs --apply plus
// --live-dev (or the emulator). Site definitions come from a private JSON file kept outside Git
// (site names can identify landowners). Re-running is safe: document IDs are deterministic and
// existing submissions are never overwritten.
//
//   node scripts/import_workbook.mjs --file data.xlsx --sites sites.private.json \
//     --nitrate-basis mg-no3-l --phosphate-basis mg-po4-l --importer-email you@psu.edu \
//     [--bdl-file per-site.xlsx] [--apply-sites] [--apply] [--live-dev]

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import ExcelJS from 'exceljs';

import { buildImportPlan, COLUMN_SPECS, normalizeHeader, parseCell } from './lib/workbookImport.mjs';

const DEV_PROJECT_ID = 'central-pa-watershed-dev';
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const flag = (name) => args.includes(name);

const file = opt('--file');
const sitesFile = opt('--sites');
if (!file || !sitesFile) {
  console.error('Usage: node scripts/import_workbook.mjs --file <xlsx|csv> --sites <sites.json> --nitrate-basis <mg-no3-l|mg-n-l> --phosphate-basis <mg-po4-l|mg-p-l> --importer-email <email> [--sheet name] [--bdl-file xlsx] [--apply-sites] [--apply] [--live-dev]');
  process.exit(2);
}

function cellValue(v) {
  if (v == null) return null;
  if (v instanceof Date) return v;
  if (typeof v === 'object') {
    if ('result' in v) return cellValue(v.result);
    if ('richText' in v) return v.richText.map((t) => t.text).join('');
    if ('text' in v) return v.text;
    return null;
  }
  return v;
}

async function readRows(path, sheetName) {
  if (path.toLowerCase().endsWith('.csv')) {
    const text = readFileSync(path, 'utf8');
    return { sheet: 'CSV', rows: text.split(/\r?\n/).filter((l) => l.trim()).map((line) => {
      const out = []; let cur = ''; let q = false;
      for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];
        if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; } else if (ch === '"') q = false; else cur += ch; }
        else if (ch === '"') q = true; else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch;
      }
      out.push(cur);
      return out.map((c) => (c === '' ? null : c));
    }) };
  }
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(path);
  const ws = sheetName ? wb.getWorksheet(sheetName) : wb.worksheets[0];
  if (!ws) throw new Error(`Sheet "${sheetName}" not found`);
  const rows = [];
  ws.eachRow({ includeEmpty: true }, (row, n) => {
    const vals = []; for (let c = 1; c <= ws.columnCount; c += 1) vals.push(cellValue(row.getCell(c).value));
    rows[n - 1] = vals;
  });
  return { sheet: ws.name, rows: rows.map((r) => r ?? []) };
}

// Per-site sheets (named by workbook site ID) still say "BDL" where the single sheet went blank.
async function readBelowDetection(path, sites) {
  const map = new Map();
  if (!path) return map;
  if (path.endsWith('.json')) {
    // {"site-id|yyyy-mm-dd": ["PARAMETER_CODE", ...]} exported from the per-site sheets.
    for (const [k, v] of Object.entries(JSON.parse(readFileSync(path, 'utf8')))) map.set(k, new Set(v));
    return map;
  }
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(path);
  for (const site of sites) {
    const ws = wb.getWorksheet(String(site.workbook_site_id));
    if (!ws) continue;
    const header = [];
    ws.getRow(1).eachCell({ includeEmpty: true }, (cell, c) => { header[c] = normalizeHeader(cellValue(cell.value)); });
    ws.eachRow((row, n) => {
      if (n === 1) return;
      const date = cellValue(row.getCell(1).value);
      if (!(date instanceof Date)) return;
      row.eachCell((cell, c) => {
        if (parseCell(cellValue(cell.value)).state !== 'below_detection') return;
        const spec = COLUMN_SPECS.find((s) => s.kind === 'measurement' && s.match.includes(header[c]));
        if (!spec) return;
        const key = `${site.site_id}|${date.toISOString().slice(0, 10)}`;
        if (!map.has(key)) map.set(key, new Set());
        map.get(key).add(spec.parameter);
      });
    });
  }
  return map;
}

const sites = JSON.parse(readFileSync(sitesFile, 'utf8'));
const fileBuf = readFileSync(file);
const fileSha256 = createHash('sha256').update(fileBuf).digest('hex');
const { sheet, rows } = await readRows(file, opt('--sheet'));
const belowDetection = await readBelowDetection(opt('--bdl-file'), sites);

const applySites = flag('--apply-sites');
const apply = flag('--apply');
const writing = applySites || apply;
const usingEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
if (writing && !usingEmulator && !flag('--live-dev')) {
  console.error('Refusing to write to the live dev project without --live-dev.');
  process.exit(1);
}

let db; let Timestamp; let GeoPoint; let importerUid = 'DRY-RUN-IMPORTER';
const importerEmail = opt('--importer-email');
if (writing || importerEmail) {
  const { initializeApp } = await import('firebase-admin/app');
  const fs = await import('firebase-admin/firestore');
  const { getAuth } = await import('firebase-admin/auth');
  const app = initializeApp({ projectId: DEV_PROJECT_ID });
  db = fs.getFirestore(app); Timestamp = fs.Timestamp; GeoPoint = fs.GeoPoint;
  if (importerEmail) {
    const user = await getAuth(app).getUserByEmail(importerEmail);
    const role = user.customClaims?.role;
    if (apply && !['ADMIN', 'QC_REVIEWER'].includes(role)) {
      console.error(`Importer must hold ADMIN or QC_REVIEWER (has ${role ?? 'none'}).`);
      process.exit(1);
    }
    importerUid = user.uid;
  }
}

// Workbook rows were collected by the lab's field team, not by the person running the import, so
// they are attributed to the import itself. This keeps the collector/reviewer separation honest:
// the importer can review rows they did not collect, but never their own field submissions.
const collectorId = opt('--collector-id') ?? 'import:supervisor-workbook';
const now = new Date();
const plan = buildImportPlan({
  rows, sheetName: sheet, fileName: basename(file), fileSha256, sites, belowDetection, importerUid: collectorId, now,
  basis: { nitrate: opt('--nitrate-basis'), phosphate: opt('--phosphate-basis') },
});

console.log(`File: ${basename(file)}  sheet: ${sheet}  sha256: ${fileSha256.slice(0, 12)}`);
console.log(`Rows: ${plan.summary?.rows ?? '?'}  ready: ${plan.summary?.ready ?? 0}  measurements: ${plan.summary?.measurements ?? 0}`);
if (plan.summary) for (const [s, n] of Object.entries(plan.summary.perSite)) console.log(`  ${s}: ${n}`);
console.log(`Below-detection entries recovered: ${[...belowDetection.values()].reduce((n, s) => n + s.size, 0)}`);
for (const w of plan.warnings) console.log(`WARN  ${w}`);
for (const e of plan.errors) console.log(`ERROR ${e}`);
if (plan.errors.length) { console.log('Nothing written. Fix the errors above and run again.'); process.exit(1); }
if (flag('--show')) console.log(JSON.stringify(plan.records.slice(0, Number(opt('--show')) || 1), null, 2));

const toFs = (v) => {
  if (v instanceof Date) return Timestamp.fromDate(v);
  if (Array.isArray(v)) return v.map(toFs);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toFs(x)]));
  return v;
};

if (applySites) {
  for (const s of sites) {
    const doc = {
      site_id: s.site_id, site_code: s.site_code, site_name_display: s.site_name_display,
      site_name_public: s.site_name_public, county: s.county, watershed_name: s.watershed_name,
      latitude: s.latitude, longitude: s.longitude, location: new GeoPoint(s.latitude, s.longitude),
      site_tolerance_m: s.site_tolerance_m ?? 30, active: true, source: 'SUPERVISOR_WORKBOOK',
      // Release clearance for public coordinates and neutral public names, decided per site in the private file.
      publication_approved: s.publication_approved === true,
      updated_at: Timestamp.fromDate(now),
    };
    await db.collection('siteCatalog').doc(s.site_id).set(doc, { merge: true });
    console.log(`site ${s.site_id} active (${s.site_code})`);
  }
}

if (!apply) { console.log(applySites ? 'Sites written. Observations not written (no --apply).' : 'Dry run: nothing written.'); process.exit(0); }

const { runValidationForSubmission } = await import('../validation/orchestrator.mjs');
const batchId = `wb-${fileSha256.slice(0, 16)}`;
await db.collection('importBatches').doc(batchId).set(toFs({
  batch_id: batchId, kind: 'SUPERVISOR_WORKBOOK', file_name: basename(file), file_sha256: fileSha256, sheet,
  importer_user_id: importerUid, collector_attribution: collectorId, created_at: now, rows: plan.summary.rows, records: plan.records.length,
  schema_version: '0.2.0',
}), { merge: true });

if (flag('--replace-batch')) {
  // Removes this batch's earlier copies only while nobody has reviewed them yet.
  const old = await db.collection('submissions').where('import_batch_id', '==', batchId).get();
  const reviewed = old.docs.filter((d) => !['PENDING_REVIEW', 'PUBLISH_FAILED'].includes(d.get('status')));
  if (reviewed.length) { console.error(`Refusing: ${reviewed.length} records in this batch are approved or published.`); process.exit(1); }
  for (const d of old.docs) await db.recursiveDelete(d.ref);
  console.log(`Removed ${old.size} unreviewed records from the earlier run of this batch.`);
}

let created = 0; let skipped = 0;
for (const r of plan.records) {
  const subRef = db.collection('submissions').doc(r.submission.submission_id);
  if ((await subRef.get()).exists) { skipped += 1; continue; }
  const revRef = subRef.collection('revisions').doc(r.revision.revision_id);
  const batch = db.batch();
  batch.create(subRef, toFs({ ...r.submission, import_batch_id: batchId }));
  batch.create(revRef, toFs({ ...r.revision, location: new GeoPoint(r.revision.latitude, r.revision.longitude) }));
  for (const m of r.measurements) batch.create(revRef.collection('measurements').doc(m.measurement_id), toFs({ ...m, entered_at: r.revision.collected_at }));
  await batch.commit();
  await runValidationForSubmission({ db, Timestamp, submissionId: r.submission.submission_id, now: new Date() });
  const after = (await subRef.get()).data();
  console.log(`${r.siteId} ${r.day} -> ${after.status}`);
  created += 1;
}
console.log(`Created ${created}, already present ${skipped}. Batch ${batchId}.`);
process.exit(0);
