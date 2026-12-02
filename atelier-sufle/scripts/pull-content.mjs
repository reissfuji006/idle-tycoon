// Copies the content published from the admin mode (Firestore /site/content) into
// content/site.json, so the static pages include it. Used by the deploy workflow before the build.
// Firestore is not publicly readable: this script authenticates with a service account.
//
// Usage: npm run pull
//   FIREBASE_SERVICE_ACCOUNT   service account key (JSON text), from the repository secrets
//   FIREBASE_PROJECT_ID        overrides the project from assets/js/firebase-config.js
//   FIRESTORE_EMULATOR_HOST    e.g. 127.0.0.1:8080, reads from the local emulator instead
// Writes "changed=true|false" to $GITHUB_OUTPUT when run in GitHub Actions.
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import config from '../assets/js/firebase-config.js';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = join(SITE, 'content/site.json');
const output = changed => { if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`); };

const project = process.env.FIREBASE_PROJECT_ID || config.projectId;
if (!project) {
  console.log('No Firebase project configured: content/site.json is kept as is.');
  output(false);
  process.exit(0);
}

let host, auth;
if (process.env.FIRESTORE_EMULATOR_HOST) {
  host = `http://${process.env.FIRESTORE_EMULATOR_HOST}`;
  auth = 'Bearer owner';
} else {
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
    console.error('FIREBASE_SERVICE_ACCOUNT is missing (repository secret).');
    process.exit(1);
  }
  const { GoogleAuth } = await import('google-auth-library');
  const client = await new GoogleAuth({
    credentials: JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT),
    scopes: ['https://www.googleapis.com/auth/datastore']
  }).getClient();
  host = 'https://firestore.googleapis.com';
  auth = `Bearer ${(await client.getAccessToken()).token}`;
}

const res = await fetch(`${host}/v1/projects/${project}/databases/(default)/documents/site/content`, { headers: { Authorization: auth } });
if (res.status === 404) {
  console.log('Nothing published from the admin mode yet: content/site.json is kept as is.');
  output(false);
  process.exit(0);
}
if (!res.ok) {
  console.error(`Could not read the published content (HTTP ${res.status}).`);
  process.exit(1);
}
const live = JSON.parse((await res.json()).fields.json.stringValue);
const local = JSON.parse(readFileSync(file, 'utf8'));
if ((live.meta?.version || 0) <= (local.meta?.version || 0)) {
  console.log(`content/site.json is up to date (version ${local.meta?.version}).`);
  output(false);
} else {
  writeFileSync(file, JSON.stringify(live, null, 1) + '\n');
  console.log(`content/site.json updated to version ${live.meta.version} (published ${live.meta.updatedAt}).`);
  output(true);
}
