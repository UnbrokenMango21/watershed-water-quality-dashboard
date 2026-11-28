import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSiteHistoryRows, keyMeasurements, revisionStanding, siteHistoryQuery, siteHistorySummary,
  SITE_HISTORY_PAGE_SIZE } from '../../web/lib/siteHistory.mjs';

const submission = (id, options = {}) => ({ submission_id: id, site_id: 'site-one', collector_user_id: options.collectorUid ?? 'collector-one',
  status: options.status ?? 'PENDING_REVIEW', current_revision_id: options.current ?? `${id}-r1`, latest_collected_at: options.latest ?? null,
  review_decision: options.decision ?? null, reviewed_revision_id: options.reviewed ?? null });
const revision = (id, no, options = {}) => ({ revision_id: id, revision_no: no, revision_status: options.status ?? 'SUBMITTED',
  collected_at: options.collected ?? null, submitted_at: options.submitted ?? null, data_collected_by: options.recordedName ?? 'Recorded Name',
  temp_c: options.tempC ?? null, collection_stage: options.stage ?? null });

test('site history query is a single site_id equality paged by document ID, never ordered by an optional date', () => {
  const plan = siteHistoryQuery('  site-one  ');
  assert.deepEqual(plan.where, [{ field: 'site_id', op: '==', value: 'site-one' }]);
  assert.deepEqual(plan.orderBy, [{ field: '__name__', direction: 'asc' }]);
  assert.equal(plan.collection, 'submissions');
  assert.equal(plan.pageSize, SITE_HISTORY_PAGE_SIZE);
  assert.equal(plan.limit, SITE_HISTORY_PAGE_SIZE + 1, 'one extra document detects another page');
  assert.ok(!plan.orderBy.some(order => /collected|submitted|updated/.test(order.field)));
  assert.equal(siteHistoryQuery('s', { pageSize: 5000 }).pageSize, SITE_HISTORY_PAGE_SIZE);
  assert.equal(siteHistoryQuery('s', { pageSize: 0 }).pageSize, 1);
  assert.throws(() => siteHistoryQuery('   '), /site ID is required/);
  assert.throws(() => siteHistoryQuery(undefined), /site ID is required/);
  assert.throws(() => siteHistoryQuery('a/b'), /slash/);
});

test('every revision becomes a row, newest collection first, undated rows last, superseded and draft revisions kept', () => {
  const groups = [
    { submission: submission('older', { current: 'older-r2', status: 'APPROVED', decision: 'APPROVE', reviewed: 'older-r2' }), revisions: [
      { revision: revision('older-r1', 1, { collected: '2026-09-01T14:00:00Z', submitted: '2026-09-01T15:00:00Z' }) },
      { revision: revision('older-r2', 2, { collected: '2026-09-01T14:00:00Z', submitted: '2026-09-03T15:00:00Z' }) },
    ] },
    { submission: submission('newer'), revisions: [{ revision: revision('newer-r1', 1, { collected: '2026-10-20T14:00:00Z' }) }] },
    { submission: submission('undated', { current: 'undated-r1' }), revisions: [{ revision: revision('undated-r1', 1) }] },
    { submission: submission('draft', { status: 'NEEDS_CORRECTION', current: 'draft-r1' }), revisions: [
      { revision: revision('draft-r1', 1, { collected: '2026-08-01T14:00:00Z' }) },
      { revision: revision('draft-r2', 2, { status: 'DRAFT', collected: '2026-08-01T14:00:00Z' }) },
    ] },
  ];
  const rows = buildSiteHistoryRows(groups);
  assert.deepEqual(rows.map(row => row.revisionId), ['newer-r1', 'older-r2', 'older-r1', 'draft-r2', 'draft-r1', 'undated-r1']);
  assert.deepEqual(rows.map(row => row.standing), ['CURRENT', 'CURRENT', 'SUPERSEDED', 'DRAFT', 'CURRENT', 'CURRENT']);
  assert.equal(rows.find(row => row.revisionId === 'older-r2').approved, true);
  assert.equal(rows.find(row => row.revisionId === 'older-r1').approved, false, 'a superseded revision is never the approved one');
  assert.equal(rows[0].href, '/review/newer');
  assert.deepEqual(siteHistorySummary(rows), { submissions: 4, revisions: 6, approved: 1,
    firstCollected: new Date('2026-08-01T14:00:00Z'), lastCollected: new Date('2026-10-20T14:00:00Z') });
});

test('the current revision falls back to the submission collection date; superseded revisions never borrow it', () => {
  const groups = [{ submission: submission('s', { current: 's-r2', latest: '2026-10-01T12:00:00Z' }), revisions: [
    { revision: revision('s-r1', 1) }, { revision: revision('s-r2', 2) }] }];
  const rows = buildSiteHistoryRows(groups);
  assert.equal(rows[0].revisionId, 's-r2');
  assert.equal(rows[0].collectedAt, '2026-10-01T12:00:00Z');
  assert.equal(rows[1].collectedAt, null);
});

test('collector naming matches the queue: verified profile only for the same UID, otherwise the recorded name', () => {
  const verified = { uid: 'collector-one', display_name: 'Current Name', identity_verified: true };
  const [row] = buildSiteHistoryRows([{ submission: submission('a'), collectorProfile: verified, revisions: [{ revision: revision('a-r1', 1, { recordedName: 'Historic Name' }) }] }]);
  assert.equal(row.collectorName, 'Current Name');
  assert.equal(row.collectorVerified, true);
  assert.equal(row.recordedName, 'Historic Name');
  const [other] = buildSiteHistoryRows([{ submission: submission('b'), collectorProfile: { ...verified, uid: 'someone-else' }, revisions: [{ revision: revision('b-r1', 1) }] }]);
  assert.equal(other.collectorName, 'Recorded Name');
  assert.equal(other.collectorVerified, false);
  assert.ok(!('collectorUid' in other), 'rows carry no account identifier');
});

test('key measurements list stored canonical values only, temperature first, without conversion', () => {
  const readings = keyMeasurements({ temp_c: 12.5, temp_f: 54.5 }, [
    { parameter_code: 'PH', display_name: 'pH', value: 7.2, unit_code: 'pH' },
    { parameter_code: 'NITRATE_MG_L', display_name: 'Nitrate', value: 0.41, unit_code: 'mg/L as N', analysis_stage: 'LAB', entered_value: 410, entered_unit_code: 'ug-n-l' },
    { parameter_code: 'DO_MG_L', display_name: 'Dissolved oxygen', value: null, unit_code: 'mg/L' },
  ]);
  assert.deepEqual(readings.map(reading => [reading.code, reading.value, reading.unit]), [
    ['WATER_TEMP_C', 12.5, 'degC'], ['NITRATE_MG_L', 0.41, 'mg/L as N'], ['PH', 7.2, 'pH']]);
  assert.equal(readings[1].stage, 'LAB');
  assert.deepEqual(keyMeasurements({ temp_c: null }, []), []);
  assert.deepEqual(keyMeasurements(null), []);
});

test('revision standing distinguishes current, superseded and draft revisions', () => {
  const s = submission('x', { current: 'x-r2' });
  assert.equal(revisionStanding(s, revision('x-r2', 2)), 'CURRENT');
  assert.equal(revisionStanding(s, revision('x-r1', 1)), 'SUPERSEDED');
  assert.equal(revisionStanding(s, revision('x-r3', 3, { status: 'DRAFT' })), 'DRAFT');
});
