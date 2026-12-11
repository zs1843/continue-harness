import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { promisify } from 'node:util';
import { dirname, resolve } from 'node:path';

const run = promisify(execFile);
const root = resolve(import.meta.dirname, '..');
const destination = resolve(root, 'tmp/pack-check');
await mkdir(destination, { recursive: true });

const archives = {};
for (const directory of ['core', 'cli']) {
  const metadata = JSON.parse(await readFile(resolve(root, 'packages', directory, 'package.json'), 'utf8'));
  await run('pnpm', ['--filter', metadata.name, 'pack', '--pack-destination', destination], {
    cwd: root,
    maxBuffer: 2 * 1024 * 1024,
  });
  archives[metadata.name] = resolve(destination, `${metadata.name.replace(/^@/, '').replaceAll('/', '-')}-${metadata.version}.tgz`);
}

// Exercise the packed packages outside the workspace, with only production dependencies.
// Repack the already installed yaml version so this check needs neither a registry nor
// the repository's development dependencies. This is not a fresh registry install check.
const sandbox = await mkdtemp(resolve(tmpdir(), 'continue-harness-pack-'));
try {
  const require = createRequire(import.meta.url);
  const yamlDirectory = dirname(await realpath(require.resolve('yaml/package.json')));
  const yamlStaging = resolve(sandbox, 'yaml/package');
  await cp(yamlDirectory, yamlStaging, { recursive: true, filter: (path) => path !== resolve(yamlDirectory, 'node_modules') });
  const yamlArchive = resolve(sandbox, 'yaml.tgz');
  await run('tar', ['-czf', yamlArchive, '-C', dirname(yamlStaging), 'package']);

  for (const [name, archive] of Object.entries(archives)) {
    const project = resolve(sandbox, name.endsWith('-core') ? 'core-consumer' : 'cli-consumer');
    await mkdir(project);
    await writeFile(resolve(project, 'package.json'), JSON.stringify({
      private: true,
      type: 'module',
      dependencies: { [name]: `file:${archive}` },
      pnpm: { overrides: { '@company/continue-harness-core': `file:${archives['@company/continue-harness-core']}`, yaml: `file:${yamlArchive}` } },
    }));
    await writeFile(resolve(project, '.npmrc'), 'hoist=false\nnode-linker=isolated\n');
    await run('pnpm', ['install', '--offline', '--prod', '--ignore-scripts', '--ignore-workspace',
      '--no-frozen-lockfile', '--store-dir', resolve(sandbox, 'store')], {
      cwd: project,
      maxBuffer: 2 * 1024 * 1024,
      env: { ...process.env, NODE_PATH: '' },
    });
    if (name.endsWith('-core')) {
      await run(process.execPath, ['--input-type=module', '-e',
        "import { validateProjectConfig } from '@company/continue-harness-core'; validateProjectConfig({ harness: { version: '0.1.0' }, project: { name: 'isolated-core' } });"],
      { cwd: project, env: { ...process.env, NODE_PATH: '' } });
    } else {
      const cli = resolve(project, 'node_modules/@company/continue-harness/bin/continue-harness.mjs');
      const expectedVersion = (await readFile(resolve(root, 'VERSION'), 'utf8')).trim();
      const version = await run(process.execPath, [cli, 'version'], { cwd: project });
      assert.equal(version.stdout.trim(), expectedVersion);
      await run(process.execPath, [cli, 'create', 'packed-project', '--skip-install'], { cwd: project });
      const config = await readFile(resolve(project, 'packed-project/.continue-harness/project.yaml'), 'utf8');
      assert.match(config, /mode: generic/);
      const intake = await run(process.execPath, [cli, 'intake', 'inspect', '--json'], { cwd: resolve(project, 'packed-project') });
      assert.equal(JSON.parse(intake.stdout).status, 'awaiting_answers');
    }
  }
  console.log('package pack check passed: isolated offline production installs, Core import, CLI version/create/intake');
} finally {
  await rm(sandbox, { recursive: true, force: true });
}
