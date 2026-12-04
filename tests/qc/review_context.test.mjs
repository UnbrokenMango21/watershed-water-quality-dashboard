import test from 'node:test';
import assert from 'node:assert/strict';
import { approvedReadingHistory, readingContext, readingKey, revisionDiff, MIN_CONTEXT_VISITS } from '../../web/lib/reviewContext.mjs';

const approved = (id, collected, { temp = null, measurements = [], status = 'PUBLISHED' } = {}) => ({
  submission: { submission_id: id, site_id: 'site-one', status, review_decision: 'APPROVE', reviewed_revision_id: `${id}-r1`, current_revision_id: `${id}-r1` },
  revisions: [{ revision: { revision_id: `${id}-r1`, revision_no: 1, revision_status: 'SUBMITTED', collected_at: collected, temp_c: temp }, measurements }],
});
const cond = (value, unit = 'uS_cm') => ({ measurement_id: `m-${value}`, parameter_code: 'CONDUCTIVITY', display_name: 'Conductivity', value, unit_code: unit });

test('history keeps only the current human-approved revision of each submission and leaves out the record under review', () => {
  const pending = approved('pending', '2026-05-01T14:00:00Z', { temp: 30, status: 'PENDING_REVIEW' });
  pending.submission.review_decision = null;
  const superseded = approved('superseded', '2026-06-01T14:00:00Z', { temp: 31 });
  superseded.submission.current_revision_id = 'superseded-r2';
  const records = [
    approved('a', '2026-03-01T14:00:00Z', { temp: 8, measurements: [cond(210)] }),
    approved('b', '2026-01-10T14:00:00Z', { temp: 2, measurements: [cond(480)] }),
    approved('self', '2026-07-01T14:00:00Z', { temp: 25, measurements: [cond(999)] }),
    pending,
    superseded,
  ];
  const history = approvedReadingHistory(records, { excludeSubmissionId: 'self' });
  const temp = history.get(readingKey('WATER_TEMP_C', 'degC'));
  assert.deepEqual(temp.points.map(p => p.value), [2, 8], 'oldest first; pending, superseded and the record itself left out');
  assert.deepEqual(history.get(readingKey('CONDUCTIVITY', 'uS_cm')).points.map(p => p.submissionId), ['b', 'a']);
});

test('a reading is compared only with history in the same parameter and canonical unit', () => {
  const records = ['a', 'b', 'c'].map((id, i) => approved(id, `2026-0${i + 1}-01T14:00:00Z`, { measurements: [cond(100 + i, 'mS_cm')] }));
  const history = approvedReadingHistory(records);
  const other = readingContext(history, { code: 'CONDUCTIVITY', unit: 'uS_cm', value: 300 });
  assert.equal(other.enough, false);
  assert.equal(other.count, 0);
});

test('context reports range, median and position without judging, and stays quiet when history is thin', () => {
  const values = [210, 250, 300, 480];
  const records = values.map((v, i) => approved(`s${i}`, `2026-0${i + 1}-01T14:00:00Z`, { measurements: [cond(v)] }));
  const history = approvedReadingHistory(records);
  const within = readingContext(history, { code: 'CONDUCTIVITY', unit: 'uS_cm', value: 459 });
  assert.equal(within.enough, true);
  assert.equal(within.count, 4);
  assert.equal(within.min, 210);
  assert.equal(within.max, 480);
  assert.equal(within.median, 275);
  assert.equal(within.position, 'within');
  assert.equal(readingContext(history, { code: 'CONDUCTIVITY', unit: 'uS_cm', value: 481 }).position, 'above');
  assert.equal(readingContext(history, { code: 'CONDUCTIVITY', unit: 'uS_cm', value: 209.9 }).position, 'below');
  assert.equal(readingContext(history, { code: 'CONDUCTIVITY', unit: 'uS_cm', value: null }).position, null);
  const thin = approvedReadingHistory(records.slice(0, MIN_CONTEXT_VISITS - 1));
  assert.equal(readingContext(thin, { code: 'CONDUCTIVITY', unit: 'uS_cm', value: 300 }).enough, false);
});

test('revision compare marks exactly the fields and measurements that changed', () => {
  const r1 = { revision_id: 'r1', collected_at: new Date('2026-10-14T14:30:00Z'), temp_entered_value: 12.5, temp_entered_unit: 'C',
    weather_condition: 'CLEAR', flow_condition: 'NORMAL', latitude: 40.1, longitude: -77.9, field_notes_original: 'Cold morning.  ', method_name: 'Probe' };
  const r2 = { ...r1, revision_id: 'r2', collected_at: { toDate: () => new Date('2026-10-14T14:30:00Z') }, temp_entered_value: 13.5,
    field_notes_original: 'Cold morning.', flow_condition: 'HIGH' };
  const before = [cond(210), { measurement_id: 'n1', parameter_code: 'NITRATE_N', display_name: 'Nitrate (as N)', entered_value: 1.2, entered_unit_code: 'mg_L', value: 1.2, unit_code: 'mg_L' }];
  const after = [cond(210), { measurement_id: 'p1', parameter_code: 'PHOSPHATE_P', display_name: 'Phosphate (as P)', entered_value: 0.05, entered_unit_code: 'mg_L', value: 0.05, unit_code: 'mg_L' }];
  const diff = revisionDiff({ revision: r1, measurements: before }, { revision: r2, measurements: after });
  const changed = diff.fields.filter(f => f.changed).map(f => f.key);
  assert.deepEqual(changed, ['water_temp', 'flow_condition'], 'same instant as Timestamp and Date is unchanged; trailing spaces are not a change');
  assert.equal(diff.fields.find(f => f.key === 'water_temp').before, '12.5 °C');
  assert.equal(diff.fields.find(f => f.key === 'position').after, '40.1, -77.9');
  const byKey = Object.fromEntries(diff.measurements.map(m => [m.key, m]));
  assert.equal(byKey.CONDUCTIVITY.changed, false);
  assert.equal(byKey.NITRATE_N.changed, true);
  assert.equal(byKey.NITRATE_N.after, null, 'removed in the correction');
  assert.equal(byKey.PHOSPHATE_P.before, null, 'added in the correction');
  assert.equal(diff.changedCount, 4);
});
