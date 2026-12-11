import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

import { loadProjectConfig, runDoctor } from '../packages/core/src/index.mjs';

test('minimal example passes Doctor without fabricated optional project records', async () => {
  const cwd = fileURLToPath(new URL('../examples/uni-app-h5-minimal/', import.meta.url));
  const { config } = await loadProjectConfig(cwd);
  const report = await runDoctor(cwd, config);
  const checks = Object.fromEntries(report.results.map((item) => [item.code, item]));
  assert.equal(report.status, 'passed');
  assert.equal(checks.GITIGNORE_ENV.status, 'passed');
  assert.equal(checks.AGENT_WORKFLOW.status, 'passed');
  for (const code of ['INTAKE', 'INPUT_MANIFEST', 'HISTORY_ROOT', 'TASK_SNAPSHOT_ROOT', 'VISUAL_BASELINE']) {
    assert.equal(checks[code].status, 'not_configured', code);
  }
});
