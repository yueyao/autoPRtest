export interface Note {
  id: string;
  title: string;
}

export interface IpcContract {
  "app:getVersion": { args: []; result: string };
  "note:list": { args: []; result: Note[] };
  "note:create": { args: [title: string]; result: Note };
  "note:delete": { args: [id: string]; result: Note };
}

export type IpcChannel = keyof IpcContract;
