import { execFile } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);

export function findUnsafeTrackedPaths(files) {
  return files.filter((file) => {
    const segments = file.split('/');
    if (segments.some((part) => ['node_modules', 'tmp', 'coverage', 'test-results', 'playwright-report'].includes(part))) return true;
    if (/(^|\/)\.vitepress\/(cache|\.temp|dist)(\/|$)/.test(file)) return true;
    return segments.some((part) => part.startsWith('.env') && part !== '.env.example');
  });
}

async function main() {
  const [tracked, deleted] = await Promise.all([
    run('git', ['ls-files', '-z'], { encoding: 'utf8' }),
    run('git', ['ls-files', '--deleted', '-z'], { encoding: 'utf8' }),
  ]);
  const deletedFiles = new Set(deleted.stdout.split('\0').filter(Boolean));
  // Check the proposed working tree, including removal of previously tracked artifacts.
  const files = tracked.stdout.split('\0').filter((file) => file && !deletedFiles.has(file));
  const forbidden = findUnsafeTrackedPaths(files);

  if (forbidden.length) {
    console.error('tracked sensitive or generated paths found:');
    for (const file of forbidden) console.error(`- ${file}`);
    process.exitCode = 1;
  } else {
    console.log(`tracked-file safety check passed: ${files.length} file(s)`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
