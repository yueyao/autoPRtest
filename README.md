# Mini Notes guardrail experiment

Electron + React 19 + TypeScript 的最小实验：可见 smoke、自主改动护栏与独立 Holdout 验收。
笔记保存在主进程内存中，关闭应用后清空。

## 本地运行

使用 Node 22（至少 22.12）和 pnpm 9：

```sh
pnpm install
pnpm run verify
pnpm run test:holdout
pnpm start
```

Linux 无头环境先安装 Chromium 系统依赖：

```sh
pnpm exec playwright install --with-deps chromium
ELECTRON_DISABLE_SANDBOX=1 xvfb-run --auto-servernum timeout 300 pnpm run verify
ELECTRON_DISABLE_SANDBOX=1 xvfb-run --auto-servernum timeout 300 pnpm run test:holdout
```

`tsc -p tsconfig.main.json` 直接输出 CommonJS 到 `dist/main/`、`dist/preload/`；
Vite 仅构建 `dist/renderer/`。`vite.config.mts` 使用 ESM 配置而不改变 Electron 包的 CommonJS 类型。
渲染层通过唯一契约 `src/shared/ipc-contract.ts` 和 `window.api.invoke` 访问主进程。

## 验证证据

- 功能地图：`feature-map.json`。
- 可见流程：`tests/verify.spec.ts`，截图 `verified-main-flow.png`。
- 独立 Holdout：`tests/holdout/core-guard.spec.ts`，10 秒启动及独立 IPC 往返。
- 结果、截图和失败 trace：`.verify-artifacts/results/`；HTML 报告：`.verify-artifacts/report/`。
- `pnpm run verify` 不调用 Holdout；独立 CI Job `verify-pr` 再单独运行 Holdout。
- Electron 使用自建 BrowserContext，因此两个测试显式保存失败截图和 trace。
  Playwright 每次运行会清理结果目录；连续运行后该目录保留最近一次测试的截图。

## GitHub 配置

1. 将本次初始化作为仓库的可信 `main` 基线；护栏面向基线之后的 Agent 任务。
   初始化包含护栏本身及锁文件，不能作为一个受 300 行限制的 Agent 修复 PR。
2. 安装 GitHub App 到当前仓库，授予 Contents、Pull requests 和 Issues 的读写权限。
   配置变量 `APP_CLIENT_ID`，Secrets `APP_PRIVATE_KEY`、`DEEPSEEK_API_KEY`。
3. 在 main 分支保护规则中将 `verify-pr` 设为必需检查。
4. 仓库所有者为 Issue 加 `ai-fix`、在同仓库 PR 评论以 `/ai-fix` 开头，或手动传入任务。
   每周一 UTC 03:00 也会触发一次小缺陷检查；无修改时不会创建 PR。

App 短效 Token 用于推送及创建 PR，从而触发后续 `pull_request` 检查。
PR 更新仅支持同仓库分支。Issue、评论和手动输入均经环境变量传入 `printf`，不作为 shell 代码展开。
Agent 完成后，宿主先核对受保护文件，再临时提交所有待检查修改，让 `BASE...HEAD` 护栏实际覆盖未提交内容；
独立验证结束后用 EXIT trap 撤回临时提交并保留修改，然后正式提交、推送并创建或更新 PR。

确定性护栏检查受保护路径、抑制/跳过指令以及最多 300 个新增行，**这是受信任仓库中的流程实验，
不是对恶意任意代码的隔离沙箱**。不要给不受信任的参与者开放带仓库写权限的 Agent 执行。
