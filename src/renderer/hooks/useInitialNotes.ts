import { useEffect, useState } from "react";
import type { Note } from "../../shared/ipc-contract";

export function useInitialNotes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [version, setVersion] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void Promise.all([window.api.invoke("app:getVersion"), window.api.invoke("note:list")])
      .then(([appVersion, initialNotes]) => {
        if (active) {
          setVersion(appVersion);
          setNotes(initialNotes);
        }
      })
      .catch(() => { if (active) setError("无法加载笔记，请重新打开应用。"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return { notes, setNotes, version, loading, error };
}
