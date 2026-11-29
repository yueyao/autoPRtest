import { contextBridge, ipcRenderer } from "electron";
import type { IpcChannel, IpcContract } from "../shared/ipc-contract";

export type RendererApi = {
  invoke<C extends IpcChannel>(
    channel: C,
    ...args: IpcContract[C]["args"]
  ): Promise<IpcContract[C]["result"]>;
};

const api: RendererApi = {
  invoke: (channel, ...args) => {
    if (channel !== "app:getVersion" && channel !== "note:list" && channel !== "note:create" && channel !== "note:delete") {
      return Promise.reject(new Error("不支持的 IPC 通道。"));
    }
    return ipcRenderer.invoke(channel, ...args);
  },
};

contextBridge.exposeInMainWorld("api", api);
