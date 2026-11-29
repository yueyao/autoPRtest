import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const { BASE_REF = "origin/main", RUN_URL, PR_MODE, ISSUE_NUM, GITHUB_STEP_SUMMARY } = process.env;
const dir = ".verify-artifacts";
fs.mkdirSync(dir, { recursive: true });

function cell(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll("|", "&#124;").replace(/[\r\n]+/g, " ");
}

const cases = [];
const metrics = [];
function collect(suite) {
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests) {
      const results = test.results ?? [];
      const status = test.status ?? (results.at(-1)?.status === "passed" ? "expected" : "unexpected");
      const duration = results.reduce((sum, result) => sum + result.duration, 0);
      cases.push(`| ${status === "expected" ? "✅" : "❌ " + cell(status)} | ${cell(spec.title)} | ${duration} |`);
      const annotations = [...(test.annotations ?? []), ...results.flatMap(result => result.annotations ?? [])];
      const values = new Set(annotations.filter(a => a.type === "metric" && a.description).map(a => a.description));
      for (const value of values) metrics.push(`- ${cell(value)}`);
    }
  }
  for (const child of suite.suites ?? []) collect(child);
}

const smoke = path.join(dir, "results.json");
const holdout = path.join(dir, "holdout", "results.json");
const reports = [smoke];
if (fs.existsSync(holdout) && (!fs.existsSync(smoke) || fs.statSync(holdout).mtimeMs >= fs.statSync(smoke).mtimeMs)) {
  reports.push(holdout);
}
for (const file of reports) {
  if (!fs.existsSync(file)) continue;
  for (const suite of JSON.parse(fs.readFileSync(file, "utf8")).suites) collect(suite);
}

function diff(...args) {
  return execFileSync("git", ["diff", ...args, "--end-of-options", `${BASE_REF || "origin/main"}...HEAD`, "--"], {
    encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
  });
}
let files = [];
let changes = "本地未检测到基准分支";
try {
  const names = diff("--no-renames", "--name-only", "-z").split("\0").filter(Boolean);
  changes = diff("--shortstat").trim() || "无文件变更";
  files = names;
} catch {
  // A local checkout may have no remote-tracking branch.
}
const ipc = files.includes("src/shared/ipc-contract.ts") ? "⚠️ **已修改（请重点审查）**" : "未修改";
const shots = path.join(dir, "pr_screenshots.md");
const report = [
  "<!-- verify-report:start -->",
  "### 🧪 Electron 自动化验证报告",
  `变更概览：${changes} · IPC 契约：${ipc}`,
  ["| 状态 | 用例 | 耗时（ms） |", "| --- | --- | ---: |",
    ...(cases.length ? cases : ["| — | 暂无 Playwright 用例结果 | — |"])].join("\n"),
  "#### 运行时指标",
  metrics.join("\n") || "*(暂无运行时指标)*",
  "#### 视觉验证截图",
  fs.existsSync(shots) ? fs.readFileSync(shots, "utf8").trim() : "*(本次运行未生成内嵌截图)*",
  "<details><summary>展开查看本次涉及的全部文件列表</summary>",
  files.map(file => `- <code>${cell(file)}</code>`).join("\n") || "暂无变更文件",
  "</details>",
  RUN_URL && `[查看完整 Actions 运行日志、HTML 报告与 Trace](${RUN_URL})`,
  "<!-- verify-report:end -->",
  PR_MODE === "create" && ISSUE_NUM && `Closes #${ISSUE_NUM}`,
].filter(Boolean).join("\n\n") + "\n";
fs.writeFileSync(path.join(dir, "pr_report.md"), report);
if (GITHUB_STEP_SUMMARY) fs.appendFileSync(GITHUB_STEP_SUMMARY, report + "\n");
