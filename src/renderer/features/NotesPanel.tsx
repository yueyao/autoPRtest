import { useState } from "react";
import type { FormEvent } from "react";
import type { Note } from "../../shared/ipc-contract";

type Props = {
  notes: Note[];
  disabled: boolean;
  onCreate: (title: string) => Promise<void>;
};

export function NotesPanel({ notes, disabled, onCreate }: Props) {
  const [title, setTitle] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || disabled || pending) return;
    setPending(true);
    setError("");
    try {
      await onCreate(title.trim());
      setTitle("");
    } catch {
      setError("添加失败，请重试。");
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-label="笔记">
      <form onSubmit={(event) => { void submit(event); }}>
        <label htmlFor="note-title">写下一件事</label>
        <div className="compose">
          <input id="note-title" data-testid="note-title-input" value={title}
            onChange={(event) => setTitle(event.target.value)} maxLength={200}
            placeholder="今天想记住什么？" autoComplete="off" disabled={disabled || pending} />
          <button data-testid="create-note-btn" disabled={disabled || pending || !title.trim()}>
            {pending ? "添加中…" : "添加"}
          </button>
        </div>
      </form>
      {error && <p role="alert">{error}</p>}
      <ul data-testid="note-list" aria-live="polite" aria-label="笔记列表">
        {notes.map((note) => <li key={note.id}>{note.title}</li>)}
      </ul>
      {!disabled && notes.length === 0 && <p className="muted">还没有笔记，从第一条开始。</p>}
    </section>
  );
}
