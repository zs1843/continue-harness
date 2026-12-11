import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { pathToFileURL } from 'node:url';
import { createGunzip } from 'node:zlib';

async function digest(path, decompress = false) {
  const hash = createHash('sha256');
  let bytes = 0;
  const sink = async (source) => {
    for await (const chunk of source) {
      bytes += chunk.length;
      hash.update(chunk);
    }
  };
  await pipeline(createReadStream(path), ...(decompress ? [createGunzip()] : []), sink);
  return { bytes, sha256: hash.digest('hex') };
}

export async function checkArchivedEvidence(root) {
  const directory = resolve(root, '.continue-harness/evidence');
  const manifest = JSON.parse(await readFile(resolve(directory, 'archives.json'), 'utf8'));
  assert.equal(manifest.version, 1, 'unsupported evidence archive manifest');
  assert.equal(manifest.format, 'gzip', 'unsupported evidence archive format');
  assert.ok(Array.isArray(manifest.archives) && manifest.archives.length, 'missing evidence archives');
  for (const entry of manifest.archives) {
    const path = resolve(root, entry.archive_path);
    const rel = relative(directory, path);
    assert.ok(rel && rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel), 'archive must stay within evidence directory');
    const compressed = await digest(path);
    assert.equal(compressed.bytes, entry.archive_bytes, `${entry.archive_path}: compressed byte count changed`);
    assert.equal(compressed.sha256, entry.archive_sha256, `${entry.archive_path}: compressed hash changed`);
    const restored = await digest(path, true);
    assert.equal(restored.bytes, entry.original_bytes, `${entry.original_path}: restored byte count changed`);
    assert.equal(restored.sha256, entry.original_sha256, `${entry.original_path}: restored hash changed`);
  }
  return manifest.archives.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const count = await checkArchivedEvidence(resolve(import.meta.dirname, '..'));
  console.log(`archived evidence check passed: ${count} gzip archive(s), compressed and original hashes verified`);
}
