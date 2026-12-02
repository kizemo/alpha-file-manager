import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function normalizeWindowsPath(directoryPath) {
  if (process.platform !== 'win32') {
    return directoryPath;
  }

  return directoryPath.replace(/^([a-z]):/, (_match, driveLetter) => `${driveLetter.toUpperCase()}:`);
}

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = normalizeWindowsPath(path.resolve(scriptDirectory, '..'));
const vitestExecutable = path.join(projectRoot, 'node_modules', 'vitest', 'vitest.mjs');
const vitestArguments = process.argv.slice(2);

// FORK-MODIFICATION 2026-12-02：给 worker 数量设上限。
//
// 修的症状：全量跑时偶发 "Error: Worker exited unexpectedly"，少报一个测试文件，
// 且没有任何断言失败。那是 worker 进程被拖死了，不是用例挂了。
// 出现在「单测与 Rust release 编译并行」时（cargo 占用 >1GB，套件又按核数开满 worker）。
//
// 设上限后，套件的峰值内存可预期；上限足够高，普通机器上不会变慢，
// 也可以在命令行用 --maxWorkers / --maxWorkers=<n> 显式覆盖。
const cpuCount = os.cpus().length;
const defaultMaxWorkers = Math.max(2, Math.min(cpuCount - 1, 8));

if (!vitestArguments.some(argument => argument.startsWith('--maxWorkers'))) {
  vitestArguments.push(`--maxWorkers=${defaultMaxWorkers}`);
}

console.log(`[vitest] cpus=${cpuCount} maxWorkers=${defaultMaxWorkers}`);

const result = spawnSync(
  process.execPath,
  [vitestExecutable, ...vitestArguments],
  {
    cwd: projectRoot,
    stdio: 'inherit',
    env: process.env,
  },
);

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
