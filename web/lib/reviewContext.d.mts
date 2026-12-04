import type { MeasurementDoc, RevisionDoc, SubmissionDoc } from './types';

export interface HistoryPoint { t: number | null; value: number; submissionId: string }
export interface ReadingHistory { code: string | null; label: string; unit: string | null; points: HistoryPoint[] }
export function readingKey(code: string | null | undefined, unit: string | null | undefined): string;
export function approvedReadingHistory(
  records: Array<{ submission: SubmissionDoc; revisions: Array<{ revision: RevisionDoc; measurements?: MeasurementDoc[] }> }>,
  options?: { excludeSubmissionId?: string | null },
): Map<string, ReadingHistory>;
export const MIN_CONTEXT_VISITS: number;
export type ReadingContext =
  | { count: number; enough: false; points: HistoryPoint[] }
  | { count: number; enough: true; min: number; max: number; median: number; position: 'within' | 'above' | 'below' | null; points: HistoryPoint[] };
export function readingContext(
  history: Map<string, ReadingHistory> | null | undefined,
  reading: { code: string | null | undefined; unit: string | null | undefined; value: number | null | undefined },
): ReadingContext;

export type DiffKind = 'datetime' | 'code' | 'text' | 'number';
export interface FieldDiff { key: string; label: string; kind: DiffKind; before: unknown; after: unknown; changed: boolean }
export interface MeasurementSide {
  entered: number | null; enteredUnit: string | null; value: number | null; unit: string | null;
  stage: string | null; analyzedAt: unknown; method: string | null; qualifier: string | null; notes: string | null;
}
export interface MeasurementDiff { key: string; label: string; before: MeasurementSide | null; after: MeasurementSide | null; changed: boolean }
export function revisionDiff(
  before: { revision: RevisionDoc | null; measurements?: MeasurementDoc[] },
  after: { revision: RevisionDoc | null; measurements?: MeasurementDoc[] },
): { fields: FieldDiff[]; measurements: MeasurementDiff[]; changedCount: number };
