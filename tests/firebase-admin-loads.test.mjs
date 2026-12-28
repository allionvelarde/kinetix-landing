import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';

// Some hosts, Vercel included, can't require() ES modules. firebase-admin loads
// jose through jwks-rsa, and jose 6 is ESM-only, which crashed every server
// route on import. package.json pins jose 5 through "overrides".
test('firebase-admin loads where require() of ES modules is unavailable', () => {
  const script = "for (const m of ['app', 'auth', 'firestore']) require('firebase-admin/' + m)";
  const run = spawnSync(process.execPath, ['--no-experimental-require-module', '-e', script], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
});
