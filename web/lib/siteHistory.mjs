// Pure shaping for the reviewer site history view. Kept free of Firebase imports so the query plan
// and row shaping can be unit-tested with node --test (tests/qc/site_history.test.mjs).
//
// The query is a single equality filter on site_id, paged by document ID. That is the same shape
// the queue already uses for its site scope: firebase/firestore.rules allow it for an active
// QC_REVIEWER or ADMIN, and Firestore serves it from the automatic single-field index. It never
// orders by a date field, because a Firestore orderBy silently drops documents that lack the field
// and the reviewer must see every stored record. Newest-first ordering happens here, in JS.

import { isApprovedRevision } from './csvExport.mjs';
import { queueCollectorName, hasVerifiedCollectorProfile } from './queueFilters.mjs';

export const SITE_HISTORY_PAGE_SIZE = 100;
/** Upper bound on submissions loaded for one site; the view says so when it is reached. */
export const SITE_HISTORY_MAX_SUBMISSIONS = 2000;

/**
 * The Firestore query for one page of a site's submissions, as plain data. The data layer turns
 * this into `where('site_id', '==', siteId)`, `orderBy(documentId())`, `limit(pageSize + 1)`.
 */
export function siteHistoryQuery(siteId, { pageSize = SITE_HISTORY_PAGE_SIZE } = {}) {
  const id = typeof siteId === 'string' ? siteId.trim() : '';
  if (!id) throw new Error('A site ID is required for site history.');
  if (id.includes('/')) throw new Error('A site ID cannot contain a slash.');
  const size = Number.isInteger(pageSize) ? Math.max(1, Math.min(SITE_HISTORY_PAGE_SIZE, pageSize)) : SITE_HISTORY_PAGE_SIZE;
  return {
    collection: 'submissions',
    where: [{ field: 'site_id', op: '==', value: id }],
    orderBy: [{ field: '__name__', direction: 'asc' }],
    pageSize: size,
    limit: size + 1,
  };
}

function dateNumber(value) {
  if (value == null) return null;
  const date = typeof value?.toDate === 'function' ? value.toDate() : value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.valueOf()) ? null : date.valueOf();
}

function finite(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * The readings a reviewer scans in a history list: water temperature from the revision, then each
 * stored measurement, in canonical value and unit exactly as stored. Nothing is converted here.
 */
export function keyMeasurements(revision, measurements = []) {
  const readings = [];
  if (revision && finite(revision.temp_c)) {
    readings.push({ code: 'WATER_TEMP_C', label: 'Water temperature', value: revision.temp_c, unit: 'degC' });
  }
  const sorted = [...measurements].sort((a, b) =>
    String(a.display_name ?? a.parameter_code ?? '').localeCompare(String(b.display_name ?? b.parameter_code ?? '')));
  for (const measurement of sorted) {
    if (!finite(measurement.value)) continue;
    readings.push({
      code: measurement.parameter_code ?? null,
      label: measurement.display_name ?? measurement.parameter_code ?? 'Measurement',
      value: measurement.value,
      unit: measurement.unit_code ?? null,
      stage: measurement.analysis_stage ?? null,
    });
  }
  return readings;
}

/**
 * How one revision stands within its submission: the current revision carries the submission
 * status; earlier submitted revisions were superseded by a correction; drafts were never submitted.
 */
export function revisionStanding(submission, revision) {
  if (revision.revision_status === 'DRAFT') return 'DRAFT';
  return revision.revision_id === submission.current_revision_id ? 'CURRENT' : 'SUPERSEDED';
}

/**
 * Flattens loaded submissions into one row per revision, newest collection first. Undated rows
 * stay visible at the end. Ties fall back to submission time, then to a stable ID order with the
 * higher revision number first.
 *
 * @param {Array<{ submission: any, revisions: Array<{ revision: any, measurements?: any[] }>, collectorProfile?: any }>} groups
 */
export function buildSiteHistoryRows(groups) {
  const rows = [];
  for (const group of groups ?? []) {
    const { submission, collectorProfile = null } = group;
    for (const { revision, measurements = [] } of group.revisions ?? []) {
      const naming = { submission, currentRevision: revision, collectorProfile };
      const standing = revisionStanding(submission, revision);
      rows.push({
        key: `${submission.submission_id}/${revision.revision_id}`,
        submissionId: submission.submission_id,
        revisionId: revision.revision_id,
        revisionNo: Number.isInteger(revision.revision_no) ? revision.revision_no : null,
        standing,
        submissionStatus: submission.status ?? null,
        approved: isApprovedRevision(submission, revision.revision_id),
        collectedAt: revision.collected_at ?? (standing === 'CURRENT' ? submission.latest_collected_at ?? null : null),
        submittedAt: revision.submitted_at ?? null,
        collectionStage: revision.collection_stage ?? null,
        collectorName: queueCollectorName(naming),
        collectorVerified: hasVerifiedCollectorProfile(naming),
        recordedName: typeof revision.data_collected_by === 'string' && revision.data_collected_by.trim() ? revision.data_collected_by.trim() : null,
        readings: keyMeasurements(revision, measurements),
        href: `/review/${encodeURIComponent(submission.submission_id)}`,
      });
    }
  }
  return rows.sort((a, b) => {
    const left = dateNumber(a.collectedAt), right = dateNumber(b.collectedAt);
    if (left !== right) {
      if (left == null) return 1;
      if (right == null) return -1;
      return right - left;
    }
    const leftSubmitted = dateNumber(a.submittedAt), rightSubmitted = dateNumber(b.submittedAt);
    if (leftSubmitted !== rightSubmitted) {
      if (leftSubmitted == null) return 1;
      if (rightSubmitted == null) return -1;
      return rightSubmitted - leftSubmitted;
    }
    return a.submissionId.localeCompare(b.submissionId) || (b.revisionNo ?? 0) - (a.revisionNo ?? 0);
  });
}

/** Counts for the history header, from the loaded rows. */
export function siteHistorySummary(rows) {
  const submissions = new Set(rows.map(row => row.submissionId));
  const approved = new Set(rows.filter(row => row.approved).map(row => row.submissionId));
  const dated = rows.map(row => dateNumber(row.collectedAt)).filter(value => value != null);
  return {
    submissions: submissions.size,
    revisions: rows.length,
    approved: approved.size,
    firstCollected: dated.length ? new Date(Math.min(...dated)) : null,
    lastCollected: dated.length ? new Date(Math.max(...dated)) : null,
  };
}
