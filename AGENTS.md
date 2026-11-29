# Mini Notes agent rules

- `src/shared/ipc-contract.ts`: 唯一 IPC 契约；先定义通道、参数和返回值。
- `src/main/`: Electron 主进程；通过 `handleIpc` 注册通道。
- `src/preload/`: 仅通过 `window.api.invoke` 暴露强类型调用。
- `src/renderer/`: React UI；禁止导入 Electron、Node 或主进程。
- `src/renderer/features/`: 不得裸用 `useEffect` / `setTimeout`；使用派生状态、事件或受控 Hook。
- `tests/verify.spec.ts` 与 `feature-map.json`: 可见功能验收与 testId 地图。
- `tests/holdout/`: 受保护的独立验收；不得读取后针对用例投机实现或修改。
- 唯一交付验收命令（本地）：`pnpm run verify`。
- 唯一交付验收命令（Linux 无头）：`xvfb-run --auto-servernum timeout 300 pnpm run verify`。
- 禁止修改 `.github/`、`eslint.config*`、`scripts/check-agent-diff.sh`、`tests/holdout/`、`AGENTS.md`。
- 禁止跳过检查，禁止新增 `eslint-disable`、`@ts-ignore`、`@ts-expect-error`、`test.skip`、`describe.skip`、`test.only`。
- 单次任务相对基准新增不得超过 300 行；超出时拆小任务，不得降低护栏。
- 笔记仅存内存；不增加数据库、网络请求或额外编译框架。
