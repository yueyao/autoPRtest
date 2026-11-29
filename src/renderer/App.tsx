import { NotesPanel } from "./features/NotesPanel";
import { useInitialNotes } from "./hooks/useInitialNotes";

export default function App() {
  const { notes, setNotes, version, loading, error } = useInitialNotes();

  async function createNote(title: string): Promise<void> {
    const note = await window.api.invoke("note:create", title);
    setNotes((current) => [...current, note]);
  }

  async function deleteNote(id: string): Promise<void> {
    const removed = await window.api.invoke("note:delete", id);
    setNotes((current) => current.filter((note) => note.id !== removed.id));
  }

  return (
    <main>
      <header>
        <p className="eyebrow">一个简单的记事空间</p>
        <h1>Mini Notes</h1>
        <p className="muted">随手记下，专注此刻。关闭应用后笔记会清空。</p>
        <span className="version">版本 <span data-testid="app-version">{version}</span></span>
      </header>
      {loading && <p role="status">正在加载…</p>}
      {error && <p role="alert">{error}</p>}
      <NotesPanel notes={notes} disabled={loading || Boolean(error)} onCreate={createNote} onDelete={deleteNote} />
    </main>
  );
}
