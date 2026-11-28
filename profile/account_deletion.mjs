// Self-service account deletion (App Store Review Guideline 5.1.1(v)).
//
// Policy decided by the project owner on 2026-11-28: submitted science stays, the person does not.
// - Never-submitted drafts are personal work in progress and are deleted with their subcollections.
// - Submitted records keep every measurement, timestamp, location and validation/review result.
//   Only personal attribution is redacted: `data_collected_by` becomes "Former volunteer" and
//   `collector_organization` is cleared on each revision; the collector's own discussion messages
//   keep their text but lose the sender's name. `collector_user_id` stays as an opaque link that
//   no longer resolves to a person once the Auth account is gone.
// - Every redaction leaves a server-authored audit entry on the submission.
// - The profile, reviewer display profile, reviewer access request and Firebase Auth account
//   are deleted last, so a failure part-way leaves a signed-in account that can retry.
// - Administrators cannot delete themselves here: another administrator must change their role
//   first, so the project can never lose its last administrator by accident.

export const REDACTED_COLLECTOR = 'Former volunteer';
export const CONFIRMATION = 'DELETE';

export class AccountDeletionError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'AccountDeletionError';
    this.code = code;
  }
}

const fail = (code, message) => { throw new AccountDeletionError(code, message); };

export function parseDeletionRequest(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) fail('invalid-argument', 'Request must be an object.');
  const extra = Object.keys(data).filter((key) => key !== 'confirm');
  if (extra.length) fail('invalid-argument', `Unsupported field(s): ${extra.join(', ')}.`);
  if (data.confirm !== CONFIRMATION) fail('failed-precondition', 'Confirm account deletion to continue.');
}

async function redactSubmission({ db, submission, uid, serverTimestamp }) {
  const revisions = await submission.ref.collection('revisions').get();
  const messages = await submission.ref.collection('messages').where('sender_uid', '==', uid).get();
  const batch = db.batch();
  for (const revision of revisions.docs) {
    batch.update(revision.ref, {
      data_collected_by: REDACTED_COLLECTOR,
      collector_organization: null,
      privacy_redacted_at: serverTimestamp(),
    });
  }
  for (const message of messages.docs) {
    batch.update(message.ref, { sender_display_name: REDACTED_COLLECTOR, privacy_redacted_at: serverTimestamp() });
  }
  batch.set(submission.ref.collection('audit').doc(), {
    action: 'PRIVACY_REDACTION',
    actor: 'system',
    reason: 'Collector deleted their account; personal attribution removed, science retained.',
    revisions_redacted: revisions.size,
    messages_redacted: messages.size,
    created_at: serverTimestamp(),
  });
  await batch.commit();
  return { revisions: revisions.size, messages: messages.size };
}

/**
 * Deletes the caller's own account. `uid` and `role` must come from a verified ID token,
 * never from the request body.
 */
export async function deleteOwnAccount({ db, auth, uid, role, data, serverTimestamp }) {
  if (typeof uid !== 'string' || !uid) fail('unauthenticated', 'Sign in to delete your account.');
  parseDeletionRequest(data);
  if (role === 'ADMIN') {
    fail('failed-precondition', 'Administrator accounts cannot be deleted from the app. Ask another administrator to change your role first.');
  }

  const owned = await db.collection('submissions').where('collector_user_id', '==', uid).get();
  let draftsDeleted = 0, submissionsRedacted = 0;
  for (const submission of owned.docs) {
    if (submission.get('status') === 'DRAFT') {
      await db.recursiveDelete(submission.ref);
      draftsDeleted += 1;
    } else {
      await redactSubmission({ db, submission, uid, serverTimestamp });
      submissionsRedacted += 1;
    }
  }

  for (const path of [['users', uid], ['reviewerDisplayProfiles', uid], ['reviewerAccessRequests', uid]]) {
    await db.recursiveDelete(db.collection(path[0]).doc(path[1]));
  }
  if (auth) {
    try {
      await auth.deleteUser(uid);
    } catch (error) {
      if (error?.code !== 'auth/user-not-found') throw error;
    }
  }
  return { deleted: true, draftsDeleted, submissionsRedacted };
}
