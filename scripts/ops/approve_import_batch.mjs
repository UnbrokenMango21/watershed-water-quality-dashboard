#!/usr/bin/env node
// Records the reviewer's approval for an imported workbook batch, one submission at a time, through
// the same applyReviewDecision path the QC Console uses (audit entry per record). Approval then
// triggers the deployed publisher. Run by the authorized reviewer only.
//   node scripts/ops/approve_import_batch.mjs <reviewer-email> <batch-id> [--limit N] [--apply]
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { applyReviewDecision } from '../../web/lib/reviewSubmission.mjs';

const [email, batchId] = process.argv.slice(2);
const li = process.argv.indexOf('--limit');
const limit = li > 0 ? Number(process.argv[li + 1]) : Infinity;
const apply = process.argv.includes('--apply');
const app = initializeApp({ projectId: 'central-pa-watershed-dev' });
const reviewer = await getAuth(app).getUserByEmail(email);
const role = reviewer.customClaims?.role;
if (!['ADMIN', 'QC_REVIEWER'].includes(role)) { console.error(`Reviewer lacks a review role (${role ?? 'none'}).`); process.exit(1); }
const db = getFirestore(app);
const snap = await db.collection('submissions').where('import_batch_id', '==', batchId).get();
const pending = snap.docs.map((d) => d.data()).filter((s) => s.status === 'PENDING_REVIEW').sort((a, b) => a.site_id.localeCompare(b.site_id));
const statuses = {}; for (const d of snap.docs) statuses[d.get('status')] = (statuses[d.get('status')] ?? 0) + 1;
console.log(`Batch ${batchId}: ${snap.size} records ${JSON.stringify(statuses)}; approving ${Math.min(limit, pending.length)}${apply ? '' : ' (dry run)'}`);
if (!apply) process.exit(0);
let n = 0;
for (const s of pending.slice(0, limit)) {
  await applyReviewDecision({
    db, Timestamp, submissionId: s.submission_id, expectedRevisionId: s.current_revision_id, decision: 'APPROVE',
    reviewerUid: reviewer.uid, reviewerRole: role,
    reason: 'Reviewed against the supervisor workbook (review status: approved) and the validation flags.',
  });
  n += 1;
}
console.log(`Approved ${n}. The publisher sends each to ArcGIS; check status in the QC Console.`);
process.exit(0);
