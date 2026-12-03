// 校验提交标题（commit subject）不含中文。
//
// 规则来源：AGENTS.md §0.2「文档」—— GitHub 仓库页「文件列表」第二列严禁出现中文。
//
// 为什么需要机器校验：GitHub 仓库首页的文件列表表格第二列（Latest commit）显示的是
// 每个路径**最后一次提交的标题**，不是 README 正文。2026-12-04 用户在仓库首页看到
// 「又出现两处中文」，根因就是有 18 条提交标题写成了中文，README 本身当时是干净的。
// 这类违规肉眼扫 README 永远发现不了，只有扫提交历史才能守住。
//
// 覆盖范围：
//   1. HEAD 全量历史的提交标题（与 GitHub 渲染用的是同一份历史）；
//   2. 暂存区有改动时，顺带检查 .git/COMMIT_EDITMSG（即将提交的标题）。
//
// 历史遗留放行名单 LEGACY：登记在案的历史中文提交（仅 8 位 SHA 前缀）。
// 它的作用是「已知的坏消息」白名单，不是永久豁免——历史重写完成后应清空。
//
// 用法：node scripts/verify-commit-subject-language.mjs

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname.replace(/^\//, '').replace(/\/$/, ''));

const CJK = /[\u2E80-\u2EFF\u3000-\u303F\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]/;

// 历史遗留的中文提交标题放行名单（8 位 SHA 前缀）。
// 2026-12-04：全历史 18 条中文提交标题已通过历史改写（git filter-repo）改写为英文，
// 旧提交已不在 HEAD 的历史里，故本名单现已清空 —— 任何新的中文标题都会直接判红。
const LEGACY = [];

function git(args) {
  return execFileSync('git', ['-C', ROOT, ...args], {
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
}

function gitDir() {
  return git(['rev-parse', '--absolute-git-dir']).trim();
}

let log;
try {
  log = git(['log', '--format=%H%x09%s', 'HEAD']);
}
catch {
  console.error('FAIL  读不到 git 历史（当前目录不是可用的 git 仓库？）');
  process.exit(1);
}

const problems = [];
const legacyHits = [];

for (const line of log.trim().split('\n').filter(Boolean)) {
  const splitAt = line.indexOf('\t');
  const sha = line.slice(0, splitAt);
  const subject = line.slice(splitAt + 1);

  if (!CJK.test(subject)) {
    continue;
  }

  if (LEGACY.some(prefix => sha.startsWith(prefix))) {
    legacyHits.push({ sha, subject });
    continue;
  }

  problems.push({ sha, subject, where: 'history' });
}

// 暂存区有改动时，检查即将提交的标题（COMMIT_EDITMSG）。
try {
  const staged = git(['diff', '--cached', '--name-only']).trim();
  if (staged) {
    const editMsg = path.join(gitDir(), 'COMMIT_EDITMSG');
    if (fs.existsSync(editMsg)) {
      const pending = fs.readFileSync(editMsg, 'utf8').split('\n')[0].trim();
      const headSubject = git(['log', '-1', '--format=%s', 'HEAD']).trim();
      // 上一次提交残留的 COMMIT_EDITMSG 不算待提交标题。
      if (pending && pending !== headSubject && CJK.test(pending)) {
        problems.push({ sha: '(pending)', subject: pending, where: 'pending' });
      }
    }
  }
}
catch {
  // 读不到暂存区就跳过这一项，不影响历史部分的判据。
}

if (problems.length) {
  console.error('');
  for (const problem of problems) {
    console.error(`FAIL  ${problem.where === 'pending' ? '待提交标题' : `提交 ${problem.sha}`}出现中文: ${problem.subject}`);
  }
  console.error('');
  console.error('提交标题必须用英文：GitHub 仓库页文件列表第二列显示的就是它。');
  console.error('历史遗留放行名单在 scripts/verify-commit-subject-language.mjs 的 LEGACY 里，登记新的坏消息才会放行。');
  process.exit(1);
}

const legacyNote = legacyHits.length ? `另有 ${legacyHits.length} 条历史遗留中文标题在放行名单里。` : '';
console.log(`OK    HEAD 全历史 + 待提交标题都没有中文。${legacyNote}`);
