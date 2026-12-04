// Pure shaping for the context a reviewer sees while deciding: how a reading compares with the
// approved history of the same site, and what changed between two revisions of one submission.
// No Firebase imports, so it is unit-tested with node --test (tests/qc/review_context.test.mjs).
//
// Nothing here converts or rounds a stored value. Readings are compared only when the parameter
// code and the canonical unit both match, so a value is never set against one in another unit.

import { isApprovedRevision } from './csvExport.mjs';
import { keyMeasurements } from './siteHistory.mjs';

function dateNumber(value) {
  if (value == null) return null;
  const date = typeof value?.toDate === 'function' ? value.toDate() : value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.valueOf()) ? null : date.valueOf();
}

function finite(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

export function readingKey(code, unit) {
  return `${code ?? ''}|${unit ?? ''}`;
}

/**
 * Approved readings at one site, grouped by parameter and canonical unit. Only the current,
 * human-approved revision of each submission counts, which is the same rule the publisher uses.
 * The submission under review is left out so its own value is never part of its baseline.
 *
 * @param {Array<{ submission: any, revisions: Array<{ revision: any, measurements?: any[] }> }>} records
 * @param {{ excludeSubmissionId?: string | null }} [options]
 * @returns {Map<string, { code: string | null, label: string, unit: string | null, points: Array<{ t: number | null, value: number, submissionId: string }> }>}
 */
export function approvedReadingHistory(records, { excludeSubmissionId = null } = {}) {
  const history = new Map();
  for (const record of records ?? []) {
    const submission = record?.submission;
    if (!submission || submission.submission_id === excludeSubmissionId) continue;
    const approved = (record.revisions ?? []).find(({ revision }) => isApprovedRevision(submission, revision?.revision_id));
    if (!approved) continue;
    const t = dateNumber(approved.revision.collected_at ?? submission.latest_collected_at);
    for (const reading of keyMeasurements(approved.revision, approved.measurements ?? [])) {
      const key = readingKey(reading.code, reading.unit);
      if (!history.has(key)) history.set(key, { code: reading.code, label: reading.label, unit: reading.unit, points: [] });
      history.get(key).points.push({ t, value: reading.value, submissionId: submission.submission_id });
    }
  }
  for (const entry of history.values()) {
    entry.points.sort((a, b) => (a.t ?? Number.POSITIVE_INFINITY) - (b.t ?? Number.POSITIVE_INFINITY));
  }
  return history;
}

/** Fewest approved visits before a range is shown; below this the view says history is thin. */
export const MIN_CONTEXT_VISITS = 3;

/**
 * Where one reading sits against the site's approved history for the same parameter and unit.
 * `position` describes, never judges: 'within', 'above' (higher than every approved visit) or
 * 'below' (lower than every approved visit). Returns `{ count }` alone when history is too thin.
 */
export function readingContext(history, { code, unit, value }) {
  const entry = history?.get(readingKey(code, unit));
  const points = entry?.points ?? [];
  const count = points.length;
  if (count < MIN_CONTEXT_VISITS) return { count, enough: false, points };
  const values = points.map(point => point.value).sort((a, b) => a - b);
  const middle = Math.floor(values.length / 2);
  const median = values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
  const min = values[0];
  const max = values.at(-1);
  const position = !finite(value) ? null : value > max ? 'above' : value < min ? 'below' : 'within';
  return { count, enough: true, min, max, median, position, points };
}

/* ---------------------------------------------------------------- revision compare -- */

const REVISION_FIELDS = [
  { key: 'collected_at', label: 'Collected', kind: 'datetime' },
  { key: 'collection_stage', label: 'Collection stage', kind: 'code' },
  { key: 'data_collected_by', label: 'Collected by', kind: 'text' },
  { key: 'collector_organization', label: 'Organization', kind: 'text' },
  { key: 'water_temp', label: 'Water temperature', kind: 'text' },
  { key: 'air_temp', label: 'Air temperature', kind: 'text' },
  { key: 'weather_condition', label: 'Weather', kind: 'code' },
  { key: 'precipitation', label: 'Precipitation', kind: 'code' },
  { key: 'flow_condition', label: 'Flow', kind: 'code' },
  { key: 'water_color', label: 'Water color', kind: 'code' },
  { key: 'water_clarity', label: 'Water clarity', kind: 'code' },
  { key: 'riparian_buffer', label: 'Riparian buffer', kind: 'code' },
  { key: 'position', label: 'Position', kind: 'text' },
  { key: 'gps_accuracy_m', label: 'GPS accuracy (m)', kind: 'number' },
  { key: 'test_type', label: 'Test type', kind: 'code' },
  { key: 'method_name', label: 'Method', kind: 'text' },
  { key: 'instrument_name', label: 'Instrument', kind: 'text' },
  { key: 'field_notes_original', label: 'Field notes', kind: 'text' },
];

function clean(value) {
  if (value == null) return null;
  if (typeof value === 'string') return value.trim() === '' ? null : value.trim();
  return value;
}

function enteredTemperature(value, unit) {
  return finite(value) ? `${value} °${unit ?? ''}`.trim() : null;
}

function revisionValue(revision, key) {
  if (!revision) return null;
  if (key === 'water_temp') return enteredTemperature(revision.temp_entered_value, revision.temp_entered_unit);
  if (key === 'air_temp') return enteredTemperature(revision.air_temp_entered_value, revision.air_temp_entered_unit);
  if (key === 'position') {
    const lat = revision.latitude ?? revision.location?.latitude;
    const lon = revision.longitude ?? revision.location?.longitude;
    return finite(lat) && finite(lon) ? `${lat}, ${lon}` : null;
  }
  if (key === 'instrument_name') return clean(revision.instrument_name) ?? clean(revision.instrument_other);
  if (key === 'test_type') return clean(revision.test_type_other) ?? clean(revision.test_type);
  return clean(revision[key]);
}

function comparable(kind, value) {
  if (value == null) return null;
  if (kind === 'datetime') return dateNumber(value);
  return value;
}

function measurementSide(measurement) {
  if (!measurement) return null;
  return {
    entered: finite(measurement.entered_value) ? measurement.entered_value : null,
    enteredUnit: clean(measurement.entered_unit_code),
    value: finite(measurement.value) ? measurement.value : null,
    unit: clean(measurement.unit_code),
    stage: clean(measurement.analysis_stage),
    analyzedAt: measurement.analyzed_at ?? null,
    method: clean(measurement.method_name),
    qualifier: clean(measurement.qualifier),
    notes: clean(measurement.notes),
  };
}

function sameMeasurement(a, b) {
  if (a == null || b == null) return a == null && b == null;
  return a.entered === b.entered && a.enteredUnit === b.enteredUnit && a.value === b.value && a.unit === b.unit
    && a.stage === b.stage && dateNumber(a.analyzedAt) === dateNumber(b.analyzedAt)
    && a.method === b.method && a.qualifier === b.qualifier && a.notes === b.notes;
}

function measurementKey(measurement) {
  return measurement.parameter_code ?? measurement.display_name ?? measurement.measurement_id;
}

/**
 * Field-by-field comparison of two revisions of one submission, earlier first. Every visit field
 * and every measurement appears once, with `changed` set when the stored values differ. Values are
 * returned as stored; the view formats them.
 *
 * @param {{ revision: any, measurements?: any[] }} before
 * @param {{ revision: any, measurements?: any[] }} after
 */
export function revisionDiff(before, after) {
  const fields = REVISION_FIELDS.map(({ key, label, kind }) => {
    const left = revisionValue(before?.revision, key);
    const right = revisionValue(after?.revision, key);
    return { key, label, kind, before: left, after: right, changed: comparable(kind, left) !== comparable(kind, right) };
  });
  const left = new Map((before?.measurements ?? []).map(m => [measurementKey(m), m]));
  const right = new Map((after?.measurements ?? []).map(m => [measurementKey(m), m]));
  const keys = [...new Set([...left.keys(), ...right.keys()])];
  const measurements = keys.map(key => {
    const a = left.get(key), b = right.get(key);
    const label = b?.display_name ?? a?.display_name ?? key;
    const sideA = measurementSide(a), sideB = measurementSide(b);
    return { key, label, before: sideA, after: sideB, changed: !sameMeasurement(sideA, sideB) };
  }).sort((x, y) => String(x.label).localeCompare(String(y.label)));
  return {
    fields,
    measurements,
    changedCount: fields.filter(f => f.changed).length + measurements.filter(m => m.changed).length,
  };
}
