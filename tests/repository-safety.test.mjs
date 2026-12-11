import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import test from 'node:test';

import { findUnsafeTrackedPaths } from '../scripts/check-safety.mjs';

const run = promisify(execFile);
const safetyScript = fileURLToPath(new URL('../scripts/check-safety.mjs', import.meta.url));

test('tracked-path safety rejects generated documentation caches and environment files', () => {
  const forbidden = [
    '.env', '.env.local', '.envrc', 'nested/.env.production',
    'site/docs/.vitepress/cache/deps/vue.js',
    'site/docs/.vitepress/.temp/app.js',
    'site/docs/.vitepress/dist/index.html',
    'node_modules/.env.example', 'tmp/.env.example',
    'nested/coverage/result.json', 'test-results/report.json', 'playwright-report/index.html',
  ];
  const allowed = [
    '.env.example', 'nested/.env.example', 'docs/environment.md',
    'site/docs/.vitepress/config.mts', 'site/docs/.vitepress/theme/index.js',
    'src/cache/strategy.mjs',
  ];
  assert.deepEqual(findUnsafeTrackedPaths([...forbidden, ...allowed]), forbidden);
});

test('tracked-path safety fails on a tracked cache and passes after its removal', async (t) => {
  const cwd = await mkdtemp(resolve(tmpdir(), 'continue-harness-safety-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  await run('git', ['init', '--quiet'], { cwd });
  const cacheFile = resolve(cwd, 'docs/.vitepress/cache/deps/vue.js');
  await mkdir(dirname(cacheFile), { recursive: true });
  await writeFile(cacheFile, '// generated cache\n');
  await writeFile(resolve(cwd, '.env.example'), 'API_KEY=\n');
  await run('git', ['add', '.'], { cwd });
  await assert.rejects(run(process.execPath, [safetyScript], { cwd }), (error) => {
    assert.match(error.stderr, /docs\/\.vitepress\/cache\/deps\/vue\.js/);
    assert.doesNotMatch(error.stderr, /\.env\.example/);
    return error.code === 1;
  });
  await rm(cacheFile);
  const { stdout } = await run(process.execPath, [safetyScript], { cwd });
  assert.match(stdout, /safety check passed: 1 file/);
});
