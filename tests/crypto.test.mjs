import test from 'node:test';
import assert from 'node:assert/strict';
import { encryptNote, decryptNote } from '../src/crypto.js';

test('encryptNote and decryptNote round-trip with AES-256-GCM', async () => {
  const secret = 'Checkpad note content: 100% local & encrypted';
  const password = 'strong-passphrase-2026';
  const payload = await encryptNote(secret, password);

  assert.equal(payload.v, 1);
  assert.ok(payload.salt && payload.iv && payload.data);

  const decrypted = await decryptNote(payload, password);
  assert.equal(decrypted, secret);
});

test('decryptNote rejects wrong password', async () => {
  const payload = await encryptNote('top secret', 'correct-password');
  await assert.rejects(() => decryptNote(payload, 'wrong-password'));
});
