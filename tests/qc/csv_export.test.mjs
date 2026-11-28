import test from 'node:test';
import assert from 'node:assert/strict';
import { APPROVED_STATUSES, EXPORT_COLUMNS, buildExportRows, csvCell, easternLocal, exportFileName, exportRowsForRevision,
  isApprovedRevision, isoUtc, protectFormula, toCsv } from '../../web/lib/csvExport.mjs';

const stamp = iso => ({ toDate: () => new Date(iso) });
const site = { site_id: 'site-one', site_code: 'SC-01', site_name_display: 'Spring Creek at Houserville', county: 'Centre', watershed_name: 'Spring Creek' };
const approved = (id, options = {}) => ({ submission_id: id, site_id: 'site-one', collector_user_id: 'collector-uid-secret', status: options.status ?? 'APPROVED',
  current_revision_id: options.current ?? `${id}-r2`, review_decision: options.decision ?? 'APPROVE', reviewed_revision_id: options.reviewed ?? `${id}-r2`,
  reviewer_user_id: 'reviewer-uid-secret', review_comment: 'Looks right', reviewed_at: stamp('2026-10-03T16:00:00Z'), schema_version: '0.2.0' });
const revision = (id, no, options = {}) => ({ revision_id: id, revision_no: no, revision_status: options.status ?? 'SUBMITTED', site_id: 'site-one',
  collected_at: stamp(options.collected ?? '2026-10-01T18:30:00Z'), submitted_at: stamp('2026-10-01T19:00:00Z'), time_known: true, time_imputed: false,
  data_collected_by: options.recordedName ?? 'Recorded Name', latitude: 40.8, longitude: -77.8, gps_accuracy_m: 4, site_distance_m: 12,
  weather_condition: 'Clear', water_color: 'Clear', flow_condition: 'Moderate', collection_stage: 'LAB_COMPLETED', test_type: 'Mixed In-situ + Lab',
  method_name: 'Multiparameter sonde', instrument_name: null, temp_entered_value: 'tempEntered' in options ? options.tempEntered : 54.5,
  temp_entered_unit: 'tempUnit' in options ? options.tempUnit : 'F', temp_c: 'tempC' in options ? options.tempC : 12.5,
  temp_f: 'tempC' in options ? options.tempC : 54.5, field_notes_original: 'Landowner gate code 1234', schema_version: '0.2.0' });
const nitrate = { measurement_id: 'm-n', parameter_code: 'NITRATE_MG_L', display_name: 'Nitrate', value: 0.41, unit_code: 'mg/L as N',
  entered_value: 410, entered_unit_code: 'ug-n-l', method_name: 'Ion chromatography', instrument_name: 'IC', qualifier: null,
  notes: 'private measurement note', entered_at: stamp('2026-10-02T12:00:00Z'), analysis_stage: 'LAB', analyzed_at: stamp('2026-10-02T11:00:00Z'), field_exception_reason: null };
const orp = { measurement_id: 'm-o', parameter_code: 'ORP_MV', display_name: 'ORP', value: -42, unit_code: 'mV', entered_value: -0.042,
  entered_unit_code: 'v', method_name: 'Probe', instrument_name: null, entered_at: stamp('2026-10-01T18:40:00Z') };

test('CSV cells neutralise formula injection in text but keep negative numbers numeric', () => {
  for (const attack of ['=HYPERLINK("http://x")', '+1+1', '-2+3', '@SUM(A1)', '\tTAB', '\rCR']) {
    assert.ok(csvCell(attack).replace(/^"/, '').startsWith("'"), `${JSON.stringify(attack)} must be prefixed`);
  }
  assert.equal(protectFormula('Spring Creek'), 'Spring Creek');
  assert.equal(csvCell('=1+1'), "'=1+1");
  assert.equal(csvCell('-0.4'), "'-0.4", 'text that looks numeric is still text and is protected');
  assert.equal(csvCell(-0.4), '-0.4', 'typed numbers are written plainly');
  assert.equal(csvCell(0), '0');
  assert.equal(csvCell(Number.NaN), '');
  assert.equal(csvCell(null), '');
  assert.equal(csvCell(undefined), '');
  assert.equal(csvCell(true), 'true');
});

test('CSV cells quote commas, quotes, line breaks and edge spaces per RFC 4180', () => {
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('line\nbreak'), '"line\nbreak"');
  assert.equal(csvCell(' padded '), '" padded "');
  assert.equal(csvCell('=a,b'), `"'=a,b"`);
  const csv = toCsv([{ a: 'x', b: 1 }], ['a', 'b']);
  assert.equal(csv, '﻿a,b\r\nx,1\r\n');
  assert.equal(toCsv([], ['a'], { bom: false }), 'a\r\n');
});

test('timestamps export as UTC ISO and Eastern local time, empty when missing', () => {
  assert.equal(isoUtc(stamp('2026-10-01T18:30:00Z')), '2026-10-01T18:30:00.000Z');
  assert.equal(isoUtc(null), '');
  assert.equal(isoUtc('not a date'), '');
  assert.equal(easternLocal('2026-10-01T18:30:00Z'), '2026-10-01 14:30 EDT');
  assert.equal(easternLocal('2026-12-01T18:30:00Z'), '2026-12-01 13:30 EST');
  assert.equal(easternLocal(undefined), '');
});

test('approval follows the publisher: approved status, APPROVE decision, reviewed revision is the current revision', () => {
  assert.deepEqual(APPROVED_STATUSES, ['APPROVED', 'PUBLISHING', 'PUBLISH_FAILED', 'PUBLISHED']);
  assert.equal(isApprovedRevision(approved('a'), 'a-r2'), true);
  assert.equal(isApprovedRevision(approved('a', { status: 'PUBLISHED' }), 'a-r2'), true);
  assert.equal(isApprovedRevision(approved('a'), 'a-r1'), false);
  assert.equal(isApprovedRevision(approved('a', { status: 'PENDING_REVIEW' }), 'a-r2'), false);
  assert.equal(isApprovedRevision(approved('a', { decision: 'NEEDS_CORRECTION' }), 'a-r2'), false);
  assert.equal(isApprovedRevision(approved('a', { reviewed: 'a-r1' }), 'a-r2'), false);
  assert.equal(isApprovedRevision(approved('a', { current: 'a-r3' }), 'a-r2'), false);
  assert.equal(isApprovedRevision(null, 'a-r2'), false);
});

test('one row per reading with canonical and entered values, units and analysis provenance exactly as stored', () => {
  const rows = exportRowsForRevision({ submission: approved('a'), site, revision: revision('a-r2', 2), measurements: [orp, nitrate],
    collectorProfile: { uid: 'collector-uid-secret', display_name: 'Verified Name', identity_verified: true } });
  assert.deepEqual(rows.map(row => row.parameter_code), ['WATER_TEMP_C', 'NITRATE_MG_L', 'ORP_MV']);
  const [temp, no3, redox] = rows;
  assert.deepEqual([temp.canonical_value, temp.canonical_unit, temp.entered_value, temp.entered_unit], [12.5, 'degC', 54.5, 'F']);
  assert.deepEqual([no3.canonical_value, no3.canonical_unit, no3.entered_value, no3.entered_unit], [0.41, 'mg/L as N', 410, 'ug-n-l']);
  assert.deepEqual([no3.analysis_stage, no3.analyzed_at_utc, no3.entered_at_utc], ['LAB', '2026-10-02T11:00:00.000Z', '2026-10-02T12:00:00.000Z']);
  assert.deepEqual([redox.canonical_value, redox.entered_value, redox.analysis_stage, redox.analyzed_at_utc], [-42, -0.042, null, '']);
  assert.equal(temp.site_name, 'Spring Creek at Houserville');
  assert.equal(temp.collected_at_utc, '2026-10-01T18:30:00.000Z');
  assert.equal(temp.collected_at_eastern, '2026-10-01 14:30 EDT');
  assert.equal(temp.collector_display_name, 'Verified Name');
  assert.equal(temp.collector_name_recorded, 'Recorded Name');
  assert.equal(temp.approved_revision, true);
  assert.equal(temp.is_current_revision, true);
  assert.equal(temp.reviewed_at_utc, '2026-10-03T16:00:00.000Z');
  for (const row of rows) assert.deepEqual(Object.keys(row).filter(key => !EXPORT_COLUMNS.includes(key)), [], 'rows only carry declared columns');
});

test('the export never carries account IDs, reviewer comments or free-text notes', () => {
  const records = [{ submission: approved('a'), site, collectorProfile: null, revisions: [{ revision: revision('a-r2', 2), measurements: [nitrate] }] }];
  const csv = toCsv(buildExportRows(records, { scope: 'approved' }));
  for (const secret of ['collector-uid-secret', 'reviewer-uid-secret', 'Looks right', 'Landowner gate code', 'private measurement note']) {
    assert.ok(!csv.includes(secret), `${secret} must not be exported`);
  }
  for (const column of ['collector_user_id', 'reviewer_user_id', 'review_comment', 'notes', 'field_notes_original']) {
    assert.ok(!EXPORT_COLUMNS.includes(column));
  }
  const [row] = buildExportRows(records);
  assert.equal(row.collector_display_name, null, 'an unverified profile never supplies a display name');
});

test('approved scope keeps only the current approved revision; all scope keeps every revision with status', () => {
  const records = [
    { submission: approved('a'), site, revisions: [{ revision: revision('a-r1', 1, { collected: '2026-09-30T12:00:00Z' }), measurements: [] }, { revision: revision('a-r2', 2), measurements: [] }] },
    { submission: { ...approved('b'), status: 'PENDING_REVIEW', review_decision: null, reviewed_revision_id: null, current_revision_id: 'b-r1' }, site,
      revisions: [{ revision: revision('b-r1', 1, { collected: '2026-09-15T12:00:00Z', tempC: null, tempEntered: null, tempUnit: null }), measurements: [] }] },
  ];
  const approvedRows = buildExportRows(records, { scope: 'approved' });
  assert.deepEqual(approvedRows.map(row => [row.revision_id, row.parameter_code]), [['a-r2', 'WATER_TEMP_C']]);
  const all = buildExportRows(records, { scope: 'all' });
  assert.deepEqual(all.map(row => [row.revision_id, row.submission_status, row.is_current_revision, row.approved_revision]), [
    ['b-r1', 'PENDING_REVIEW', true, false], ['a-r1', 'APPROVED', false, false], ['a-r2', 'APPROVED', true, true]]);
  assert.equal(all[0].parameter_code, undefined, 'a revision with no readings still gets one row');
  assert.equal(all[1].reviewed_at_utc, '', 'only the reviewed revision carries the review time');
  assert.throws(() => buildExportRows(records, { scope: 'public' }), /Unknown export scope/);
});

test('file names are descriptive and safe', () => {
  const now = new Date('2026-11-28T15:00:00Z');
  assert.equal(exportFileName({ scope: 'approved', now }), 'watershed-watch-approved-2026-11-28.csv');
  assert.equal(exportFileName({ scope: 'all', siteId: 'SC/01 ../x', now }), 'watershed-watch-all-records-site-sc-01-x-2026-11-28.csv');
});
