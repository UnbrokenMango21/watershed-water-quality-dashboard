#!/usr/bin/env node
// Writes Application Default Credentials for this Mac from the existing `firebase login`, so the
// repo's firebase-admin scripts run as the signed-in owner. File is private (0600) and outside Git.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const api = require('firebase-tools/lib/api.js');
const store = JSON.parse(readFileSync(join(homedir(), '.config/configstore/firebase-tools.json'), 'utf8'));
const refresh = store.tokens?.refresh_token;
if (!refresh) { console.error('No firebase login found. Run: npx firebase login'); process.exit(1); }
const out = join(homedir(), '.config/ww-adc.json');
mkdirSync(join(homedir(), '.config'), { recursive: true });
writeFileSync(out, JSON.stringify({ type: 'authorized_user', client_id: api.clientId(), client_secret: api.clientSecret(), refresh_token: refresh, quota_project_id: 'central-pa-watershed-dev' }), { mode: 0o600 });
console.log(`ADC ready for ${store.user?.email?.replace(/^(.{3}).*(@.*)$/, '$1***$2') ?? 'firebase login'}`);
