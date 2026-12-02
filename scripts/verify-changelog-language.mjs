// 校验英文版 CHANGELOG.md 不含中文。
//
// 为什么需要它：应用内的「英文更新日志」读的就是根目录这一份 ——
// src/modules/changelog/composables/use-changelog.ts 里写着
//   import changelogContentEn from '@/../CHANGELOG.md?raw'
// 而 public/changelog/ 下没有 en 目录（只有 ch/de/es/... ），英文用户
// 看到的更新弹窗内容完全来自这份文件。
//
// 实测事故（2026-12-04）：[3.10.1] 整段条目还留在中文，另有两条更早的条目
// 拿中文文件名当例子 —— 英文用户打开更新弹窗会读到一整段中文。
// 英文版 README 的那道闸门（verify-readme-language.mjs）管不到这里，
// 所以补上这一道。
//
// 用法：node scripts/verify-changelog-language.mjs

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname.replace(/^\//, '').replace(/\/$/, ''));
const TARGET = path.join(ROOT, 'CHANGELOG.md');

// 与 verify-readme-language.mjs 同一条正则：汉字、兼容汉字、中日韩标点、全角字符。
const CJK = /[\u2E80-\u2EFF\u3000-\u303F\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]/;

if (!fs.existsSync(TARGET)) {
  console.error('FAIL  CHANGELOG.md 不存在');
  process.exit(1);
}

const lines = fs.readFileSync(TARGET, 'utf8').split('\n');
const problems = [];

for (let index = 0; index < lines.length; index += 1) {
  const line = lines[index];

  if (!CJK.test(line)) {
    continue;
  }

  problems.push({ lineNumber: index + 1, line: line.trim() });
}

if (problems.length) {
  console.error('');
  for (const problem of problems) {
    console.error(`FAIL  CHANGELOG.md 第 ${problem.lineNumber} 行出现中文: ${problem.line}`);
  }
  console.error('');
  console.error('英文版更新日志是给英文用户看的（应用内英文更新日志读的就是这份文件）。');
  console.error('把它改写成英文，或把中文内容挪进 public/changelog/ch/changelog.md。');
  process.exit(1);
}

console.log('OK    CHANGELOG.md 全文没有中文。');
