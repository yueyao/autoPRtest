import { useState } from "react";
import type { FormEvent } from "react";
import type { Note } from "../../shared/ipc-contract";

type Props = {
  notes: Note[];
  disabled: boolean;
  onCreate: (title: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
};

export function NotesPanel({ notes, disabled, onCreate, onDelete }: Props) {
  const [title, setTitle] = useState("");
  const [pending, setPending] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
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

  async function remove(id: string) {
    if (disabled || deletingId) return;
    setDeletingId(id);
    setError("");
    try {
      await onDelete(id);
    } catch {
      setError("删除失败，请重试。");
    } finally {
      setDeletingId(null);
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
        {notes.map((note) => (
          <li key={note.id}>
            <span className="note-title">{note.title}</span>
            <button
              type="button"
              data-testid="note-delete-btn"
              aria-label={`删除 ${note.title}`}
              disabled={disabled || deletingId === note.id}
              onClick={() => { void remove(note.id); }}
            >
              删除
            </button>
          </li>
        ))}
      </ul>
      {!disabled && notes.length === 0 && <p className="muted">还没有笔记，从第一条开始。</p>}
    </section>
  );
}
