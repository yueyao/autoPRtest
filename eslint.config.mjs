import tseslint from "typescript-eslint";

const rendererMessage = "渲染进程禁止直接导入主进程或 Node 模块，请先在 src/shared/ipc-contract.ts 定义契约，再通过 window.api.invoke 调用。";

export default tseslint.config(
  { ignores: ["dist/**", ".verify-artifacts/**", "test-results/**", "node_modules/**"] },
  ...tseslint.configs.recommended,
  {
    files: ["src/renderer/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "no-restricted-imports": ["error", {
        patterns: [{ group: ["electron", "electron/*", "node:*", "../main/*", "**/main/*"], message: rendererMessage }],
      }],
    },
  },
  {
    files: ["src/main/**/*.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "no-restricted-imports": ["error", {
        patterns: [{ group: ["react", "react/*", "react-dom", "react-dom/*", "../renderer/*", "**/renderer/*"], message: "主进程禁止导入 React 或渲染进程，请通过 src/shared/ipc-contract.ts 定义跨进程契约。" }],
      }],
      "no-restricted-syntax": ["error", {
        selector: "CallExpression[callee.object.name='ipcMain'][callee.property.name='handle']",
        message: "请使用 src/main/ipc.ts 的强类型 handleIpc 注册通道。",
      }],
    },
  },
  { files: ["src/main/ipc.ts"], rules: { "no-restricted-syntax": "off" } },
  {
    files: ["src/renderer/features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": ["error",
        { selector: "CallExpression[callee.name='useEffect']", message: "功能组件禁止裸用 useEffect，请使用派生状态、事件处理器或 src/renderer/hooks 中的受控 Hook。" },
        { selector: "CallExpression[callee.name='setTimeout']", message: "功能组件禁止裸用 setTimeout，请使用事件处理器、受控 Hook 或明确回调。" },
      ],
    },
  },
);
