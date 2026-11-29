# Mini Notes guardrail experiment

Electron + React 19 + TypeScript 的最小实验：可见 smoke、自主改动护栏与独立 Holdout 验收。
笔记保存在主进程内存中，关闭应用后清空。

## 本地运行

使用 Node 22（至少 22.12）和 pnpm 9.15.9。在仓库根目录安装依赖，构建并启动应用。

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm start
```

`tsc -p tsconfig.main.json` 直接输出 CommonJS 到 `dist/main/`、`dist/preload/`；
Vite 仅构建 `dist/renderer/`。`vite.config.mts` 使用 ESM 配置而不改变 Electron 包的 CommonJS 类型。
渲染层通过唯一契约 `src/shared/ipc-contract.ts` 和 `window.api.invoke` 访问主进程。

## 从本地开发分支提交 PR

合入 `main` 需要 **`verify-pr` 通过，并获得至少 1 位有审批资格的审查者批准**。推送新的改动会使已有批准失效。手动创建的 PR 会自动触发验收。[GitHub 仓库规则](https://github.com/yueyao/autoPRtest/rules)

### 1. 从最新 main 创建分支

在干净的工作区执行以下命令，将示例分支名换成本次任务的名称。

```sh
git fetch origin
git switch --no-track -c feat/note-search origin/main
pnpm install --frozen-lockfile
```

每个 PR 相对基准最多新增 **300 行**，删除行不能抵扣，分成多个 commit 仍按整个 PR 计算。超过上限时，拆成可独立验收的小任务。

静态护栏会拒绝触碰 `.github/`、`eslint.config*`、`scripts/`、`tests/holdout/` 或 `AGENTS.md` 的 PR。新增行也会被扫描，禁止加入抑制检查、跳过测试或只运行指定用例的指令。改动可见功能时，在 `tests/verify.spec.ts` 验证用户操作，并同步 `feature-map.json` 中受影响的 testId。[完整开发规则](AGENTS.md)

### 2. 提交改动后自检

用 `git add` 暂存本次任务的文件，包括新建的文件，然后执行以下命令。

```sh
git diff --cached --check
git commit
git status --short
git diff --stat origin/main...HEAD
```

确认 `git status --short` 输出为空。静态护栏比较 `origin/main...HEAD`，只检查已经提交的差异。按 CI 的顺序运行三项检查。

```sh
bash scripts/check-agent-diff.sh origin/main &&
  pnpm run verify &&
  pnpm run test:holdout
```

`pnpm run verify` 是本地交付验收命令，依次执行类型检查、ESLint、构建和 Electron 冒烟测试。最后单独运行的 Holdout 验证启动时限和独立 IPC 往返。Linux 无头环境先安装 Chromium 系统依赖，再用以下命令完成同样的检查。

```sh
pnpm exec playwright install --with-deps chromium
export ELECTRON_DISABLE_SANDBOX=1
bash scripts/check-agent-diff.sh origin/main &&
  xvfb-run --auto-servernum timeout 300 pnpm run verify &&
  xvfb-run --auto-servernum timeout 300 pnpm run test:holdout
```

### 3. 推送、开 PR 并请求审查

三项检查通过后，推送当前分支。在 GitHub 网页创建目标为 `main` 的 PR，或使用已登录的 GitHub CLI。

```sh
git push -u origin HEAD
gh pr create --base main --fill
gh pr checks --required --watch
```

检查失败时，打开 PR 的 **Checks → verify-pr**，查看第一个失败步骤。若静态护栏拦截，用 `git diff origin/main...HEAD` 核对受保护路径、禁用指令或新增行数。若运行时验证失败，查看测试日志及本次运行保存的截图和 Trace。修复后提交并推送到同一分支，GitHub 会重新验收。检查通过后请另一位有审批资格的审查者批准，再合并。合并后可删除本次开发分支。[独立验收工作流](.github/workflows/ci-holdout.yml)

## 在哪里查看报告和截图

| 场景 | 查看位置 |
| --- | --- |
| 本地冒烟测试 | `.verify-artifacts/screenshots/01-initial.png` 和 `02-after-create.png` 分别是初始画面和创建笔记后的画面。HTML 报告位于 `.verify-artifacts/report/index.html`，Trace 在 `.verify-artifacts/results/` 的用例目录中。 |
| 本地独立验收 | Holdout 的报告和结果单独写入 `.verify-artifacts/holdout/`。两次测试完成后，可运行 `node scripts/build-verify-report.mjs` 生成 `.verify-artifacts/pr_report.md`。 |
| 手动提交的 PR | 在 **Actions → Independent Holdout → Summary** 查看报告。验收失败时，可在该次运行的 **Artifacts** 下载已生成的证据，保留 7 天。 |
| AI Worker 创建或更新的 PR | 在 PR 正文和 AI Worker 的 Job Summary 查看用例耗时、首屏启动耗时、Warning 数、IPC 契约变动提醒、并排截图和文件清单。 |

`verify-assets` 是存放 PR 截图的孤儿分支。AI Worker 将图片写入该分支的 `runs/<运行 ID>/`，PR 正文通过仓库链接引用图片。清理已合并的开发分支时请保留 `verify-assets`，删除它会使引用这些路径的历史 PR 图片失效。

## GitHub 配置

1. 将本次初始化作为仓库的可信 `main` 基线；护栏面向基线之后的 Agent 任务。
   初始化包含护栏本身及锁文件，不能作为一个受 300 行限制的 Agent 修复 PR。
2. 安装 GitHub App 到当前仓库，授予 Contents、Pull requests 和 Issues 的读写权限。
   配置变量 `APP_CLIENT_ID`，Secrets `APP_PRIVATE_KEY`、`DEEPSEEK_API_KEY`。
3. 在 `main` 规则集中要求通过 PR 合并、`verify-pr` 成功、至少 1 个批准，并在新变更推送时撤销旧批准。
4. 仓库所有者为 Issue 加 `ai-fix`、在同仓库 PR 评论以 `/ai-fix` 开头，或手动传入任务。
   每周一 UTC 03:00 也会触发一次小缺陷检查；无修改时不会创建 PR。

App 短效 Token 用于推送及创建 PR，从而触发后续 `pull_request` 检查。
PR 更新仅支持同仓库分支。Issue、评论和手动输入均经环境变量传入 `printf`，不作为 shell 代码展开。
Agent 完成后，宿主先在任务分支提交待验收修改，再对该提交执行护栏和冒烟验证。成功后发布截图、生成报告并推送经过检查的提交。
关联 Issue 或 PR 的任务失败时，AI Worker 会回写失败原因和运行链接，并将标签从 `ai-fix` 转为 `ai-rejected`（护栏拦截）或 `ai-failed`（验证或执行失败）。[AI Worker 工作流](.github/workflows/ai-worker.yml)

确定性护栏检查受保护路径、抑制/跳过指令以及最多 300 个新增行，**这是受信任仓库中的流程实验，
不是对恶意任意代码的隔离沙箱**。不要给不受信任的参与者开放带仓库写权限的 Agent 执行。
