import { ipcMain } from "electron";
import type { IpcChannel, IpcContract } from "../shared/ipc-contract";

export function handleIpc<C extends IpcChannel>(
  channel: C,
  handler: (...args: IpcContract[C]["args"]) =>
    IpcContract[C]["result"] | Promise<IpcContract[C]["result"]>,
): void {
  ipcMain.handle(channel, (_event, ...args: IpcContract[C]["args"]) => handler(...args));
}
