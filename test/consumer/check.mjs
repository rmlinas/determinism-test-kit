import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const tscBin = path.join(packageRoot, 'node_modules', 'typescript', 'bin', 'tsc');

/**
 * @param {string} command
 * @param {string[]} args
 * @param {string} cwd
 */
function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    stdio: 'pipe',
  });
  if (result.status !== 0) {
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim();
    throw new Error(`${command} ${args.join(' ')} failed with ${result.status}${output ? `\n${output}` : ''}`);
  }
  return result;
}

const packDir = fs.mkdtempSync(path.join(os.tmpdir(), 'determinism-test-kit-pack-'));
const consumerDir = fs.mkdtempSync(path.join(os.tmpdir(), 'determinism-test-kit-consumer-'));

try {
  run('npm', ['pack', '--pack-destination', packDir], packageRoot);
  const archives = fs.readdirSync(packDir).filter((name) => name.endsWith('.tgz'));
  if (archives.length !== 1) {
    throw new Error(`expected one package archive, found ${archives.join(', ') || 'none'}`);
  }

  const archivePath = path.join(packDir, archives[0]);
  const listing = run('tar', ['-tzf', archivePath], packDir).stdout;
  if (listing.includes('repeatability-kit')) {
    throw new Error('archive still mentions the previous package name');
  }
  for (const forbidden of ['docs/', 'events/', 'test/', 'node_modules/', '.git']) {
    if (listing.split('\n').some((entry) => entry.includes(forbidden))) {
      throw new Error(`archive contains unexpected path: ${forbidden}`);
    }
  }

  fs.writeFileSync(
    path.join(consumerDir, 'package.json'),
    `${JSON.stringify({ name: 'determinism-test-kit-consumer', private: true, type: 'module' }, null, 2)}\n`,
  );
  run('npm', ['install', archivePath], consumerDir);

  const installed = JSON.parse(
    fs.readFileSync(path.join(consumerDir, 'node_modules', 'determinism-test-kit', 'package.json'), 'utf8'),
  );
  if (installed.name !== 'determinism-test-kit') {
    throw new Error('installed package name mismatch');
  }
  if (installed.dependencies?.['repeatability-kit'] || installed.devDependencies?.['repeatability-kit']) {
    throw new Error('installed package depends on the previous package name');
  }

  fs.copyFileSync(
    path.join(packageRoot, 'test', 'consumer', 'consumer.ts'),
    path.join(consumerDir, 'consumer.ts'),
  );
  fs.copyFileSync(
    path.join(packageRoot, 'test', 'consumer', 'select-repeat-forbidden.ts'),
    path.join(consumerDir, 'select-repeat-forbidden.ts'),
  );
  fs.copyFileSync(
    path.join(packageRoot, 'test', 'consumer', 'run-example.mjs'),
    path.join(consumerDir, 'run-example.mjs'),
  );

  run(
    process.execPath,
    [
      tscBin,
      '--strict',
      '--noEmit',
      '--module',
      'nodenext',
      '--moduleResolution',
      'nodenext',
      '--target',
      'es2022',
      '--moduleDetection',
      'force',
      'consumer.ts',
    ],
    consumerDir,
  );
  run(
    process.execPath,
    [
      tscBin,
      '--strict',
      '--noEmit',
      '--module',
      'nodenext',
      '--moduleResolution',
      'nodenext',
      '--target',
      'es2022',
      '--moduleDetection',
      'force',
      'select-repeat-forbidden.ts',
    ],
    consumerDir,
  );
  run(process.execPath, ['run-example.mjs'], consumerDir);

  console.log('consumer install check passed');
} finally {
  fs.rmSync(packDir, { recursive: true, force: true });
  fs.rmSync(consumerDir, { recursive: true, force: true });
}
