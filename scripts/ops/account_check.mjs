#!/usr/bin/env node
// Account status for one email (no UID printed). --send-link opens a fresh verification link in the
// browser for the owner's own account. --uid prints only the UID for shell use.
import { execFile } from 'node:child_process';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
const email = process.argv[2];
const auth = getAuth(initializeApp({ projectId: 'central-pa-watershed-dev' }));
const u = await auth.getUserByEmail(email);
if (process.argv.includes('--uid')) { await new Promise((done) => process.stdout.write(u.uid, done)); process.exit(0); }
console.log(JSON.stringify({ verified: u.emailVerified, disabled: u.disabled, role: u.customClaims?.role ?? null, providers: u.providerData.map((p) => p.providerId) }));
if (!u.emailVerified && process.argv.includes('--send-link')) {
  const link = await auth.generateEmailVerificationLink(email);
  execFile('open', [link]);
  console.log('Opened a verification link in your browser. Confirm there, then run the next block.');
}
