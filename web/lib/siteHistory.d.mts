import type { ReviewerDisplayProfile } from './queue-types';
import type { MeasurementDoc, RevisionDoc, SubmissionDoc, SubmissionStatus } from './types';

export const SITE_HISTORY_PAGE_SIZE: number;
export const SITE_HISTORY_MAX_SUBMISSIONS: number;
export interface SiteHistoryQueryPlan {
  collection: 'submissions';
  where: Array<{ field: 'site_id'; op: '=='; value: string }>;
  orderBy: Array<{ field: '__name__'; direction: 'asc' }>;
  pageSize: number;
  limit: number;
}
export function siteHistoryQuery(siteId: string, options?: { pageSize?: number }): SiteHistoryQueryPlan;
export interface KeyReading {
  code: string | null;
  label: string;
  value: number;
  unit: string | null;
  stage?: 'FIELD' | 'LAB' | null;
}
export function keyMeasurements(revision: RevisionDoc | null, measurements?: MeasurementDoc[]): KeyReading[];
export type RevisionStanding = 'CURRENT' | 'SUPERSEDED' | 'DRAFT';
export function revisionStanding(submission: SubmissionDoc, revision: RevisionDoc): RevisionStanding;
export interface SiteHistoryGroup {
  submission: SubmissionDoc;
  collectorProfile?: ReviewerDisplayProfile | null;
  revisions: Array<{ revision: RevisionDoc; measurements?: MeasurementDoc[] }>;
}
export interface SiteHistoryRow {
  key: string;
  submissionId: string;
  revisionId: string;
  revisionNo: number | null;
  standing: RevisionStanding;
  submissionStatus: SubmissionStatus | null;
  approved: boolean;
  collectedAt: unknown;
  submittedAt: unknown;
  collectionStage: string | null;
  collectorName: string;
  collectorVerified: boolean;
  recordedName: string | null;
  readings: KeyReading[];
  href: string;
}
export function buildSiteHistoryRows(groups: SiteHistoryGroup[]): SiteHistoryRow[];
export function siteHistorySummary(rows: SiteHistoryRow[]): {
  submissions: number; revisions: number; approved: number; firstCollected: Date | null; lastCollected: Date | null;
};
