import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { checkArchivedEvidence } from '../scripts/check-evidence.mjs';

async function fixture(t) {
  const root = await mkdtemp(resolve(tmpdir(), 'continue-harness-evidence-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const directory = resolve(root, '.continue-harness/evidence');
  await mkdir(directory, { recursive: true });
  const original = Buffer.from('{"status":"failed","reason":"unresolved acceptance"}\n');
  const archive = gzipSync(original);
  const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
  const manifest = { version: 1, format: 'gzip', archives: [{
    original_path: '.continue-harness/evidence/commands.ndjson',
    archive_path: '.continue-harness/evidence/commands.ndjson.gz',
    original_bytes: original.length,
    original_sha256: hash(original),
    archive_bytes: archive.length,
    archive_sha256: hash(archive),
  }] };
  await writeFile(resolve(directory, 'commands.ndjson.gz'), archive);
  await writeFile(resolve(directory, 'archives.json'), JSON.stringify(manifest));
  return { root, directory, manifest };
}

test('archived evidence preserves the original failure record without a plaintext copy', async (t) => {
  const { root, directory } = await fixture(t);
  await assert.rejects(readFile(resolve(directory, 'commands.ndjson')), { code: 'ENOENT' });
  assert.equal(await checkArchivedEvidence(root), 1);
});

test('archived evidence rejects changed archive bytes', async (t) => {
  const { root, directory } = await fixture(t);
  await writeFile(resolve(directory, 'commands.ndjson.gz'), gzipSync('changed evidence'));
  await assert.rejects(checkArchivedEvidence(root), /compressed (byte count|hash) changed/);
});

test('archived evidence checks restored content against the original fingerprint', async (t) => {
  const { root, directory, manifest } = await fixture(t);
  manifest.archives[0].original_sha256 = '0'.repeat(64);
  await writeFile(resolve(directory, 'archives.json'), JSON.stringify(manifest));
  await assert.rejects(checkArchivedEvidence(root), /restored hash changed/);
});
