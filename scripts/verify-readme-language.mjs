// 校验英文版 README.md 不含中文。
//
// 规则来源：AGENTS.md §0.2「文档」—— 英文版 README 的文件列表里严禁出现中文。
// 唯一允许出现中文的地方是顶部的语言切换条（它带 README.zh-CN.md 链接），
// 因为那两个字是语言名，不是文件名。
//
// 为什么要机器校验：这条规则靠肉眼守不住 —— README 里夹一个中文文件名没人会发现，
// 而英文 README 的读者根本看不懂那个名字。
//
// 用法：node scripts/verify-readme-language.mjs

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname.replace(/^\//, '').replace(/\/$/, ''));
const TARGET = path.join(ROOT, 'README.md');

const CJK = /[\u2E80-\u2EFF\u3000-\u303F\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]/;

if (!fs.existsSync(TARGET)) {
  console.error('FAIL  README.md 不存在');
  process.exit(1);
}

const lines = fs.readFileSync(TARGET, 'utf8').split('\n');
const problems = [];

for (let index = 0; index < lines.length; index++) {
  const line = lines[index];

  if (!CJK.test(line)) {
    continue;
  }

  // 语言切换条：带 README.zh-CN.md 链接的那一行。
  if (line.includes('README.zh-CN.md')) {
    continue;
  }

  problems.push({ lineNumber: index + 1, line: line.trim() });
}

if (problems.length) {
  console.error('');
  for (const problem of problems) {
    console.error(`FAIL  README.md 第 ${problem.lineNumber} 行出现中文: ${problem.line}`);
  }
  console.error('');
  console.error('英文版 README 的文件列表/路径示例里不能出现中文（语言切换条除外）。');
  console.error('把中文改成英文原名，或移回 README.zh-CN.md。');
  process.exit(1);
}

console.log('OK    README.md 的语言切换条之外没有中文。');
