import { app, BrowserWindow } from "electron";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { handleIpc } from "./ipc";
import type { Note } from "../shared/ipc-contract";

const notes: Note[] = [];

function createWindow(): void {
  const window = new BrowserWindow({
    width: 760,
    height: 640,
    minWidth: 360,
    minHeight: 420,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, "../preload/index.js"),
    },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event) => event.preventDefault());
  void window.loadFile(path.join(__dirname, "../renderer/index.html"));
}

void app.whenReady().then(() => {
  handleIpc("app:getVersion", () => app.getVersion());
  handleIpc("note:list", () => [...notes]);
  handleIpc("note:create", (title) => {
    if (typeof title !== "string" || !title.trim() || title.trim().length > 200) {
      throw new Error("笔记标题须为 1–200 个字符。");
    }
    const note: Note = { id: randomUUID(), title: title.trim() };
    notes.push(note);
    return note;
  });
  handleIpc("note:delete", (id) => {
    const index = notes.findIndex((note) => note.id === id);
    if (index === -1) throw new Error("笔记不存在。");
    return notes.splice(index, 1)[0];
  });
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
