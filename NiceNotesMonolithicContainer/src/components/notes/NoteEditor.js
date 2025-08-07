import React, { useState, useEffect, useRef } from "react";

/**
 * Edit a note (create/update), attachments, tags/folders.
 * Accessible and responsive.
 */
// PUBLIC_INTERFACE
function NoteEditor({ note, sessionToken, onClose }) {
  const isNew = !note.id;
  const [title, setTitle] = useState(note.title || "");
  const [content, setContent] = useState(note.content || "");
  const [tags, setTags] = useState(note.tags || "");
  const [folder, setFolder] = useState(note.folder || "");
  const [saving, setSaving] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const attachInput = useRef();

  useEffect(() => {
    if (!isNew) fetchAttachments();
    // eslint-disable-next-line
  }, [note.id]);

  const fetchAttachments = async () => {
    const resp = await fetch(`/api/notes/${note.id}/attachments`, {
      headers: { "X-Session-Token": sessionToken },
    });
    if (resp.ok) {
      const data = await resp.json();
      setAttachments(data.attachments || []);
    }
  };

  const saveNote = async () => {
    setSaving(true);
    const method = isNew ? "POST" : "PUT";
    const url = isNew ? "/api/notes" : `/api/notes/${note.id}`;
    const body = { title, content, tags, folder };
    const resp = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-Session-Token": sessionToken,
      },
      body: JSON.stringify(body),
    });
    if (resp.ok) onClose(true);
    setSaving(false);
  };

  const uploadAttachment = async (e) => {
    const file = e.target.files[0];
    if (!file || !note.id) return;
    const fd = new FormData();
    fd.append("file", file);
    await fetch(`/api/notes/${note.id}/attachments`, {
      method: "POST",
      headers: { "X-Session-Token": sessionToken },
      body: fd,
    });
    fetchAttachments();
    attachInput.current.value = "";
  };

  return (
    <div style={{
      position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh",
      background: "rgba(0,0,0,0.24)", display: "flex", alignItems: "center", justifyContent: "center"
    }}>
      <div style={{
        background: "white", borderRadius: 12, padding: 28, minWidth: 320, maxWidth: 480,
        boxShadow: "0 4px 32px rgba(36,36,36,0.15)", position: "relative"
      }}>
        <button
          style={{ position: "absolute", right: 12, top: 12 }}
          aria-label="Close editor"
          onClick={() => onClose(false)}
        >✕</button>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <input
            value={title}
            placeholder="Title"
            aria-label="Note title"
            disabled={saving}
            style={{ fontWeight: "bold", fontSize: 18 }}
            onChange={e => setTitle(e.target.value)}
            autoFocus
          />
          <textarea
            rows={8}
            value={content}
            aria-label="Note content"
            placeholder="Write your note here..."
            onChange={e => setContent(e.target.value)}
            disabled={saving}
            style={{ resize: "vertical", minHeight: 128 }}
          />
          <input
            value={tags}
            placeholder="Tags (comma separated)"
            onChange={e => setTags(e.target.value)}
            aria-label="Tags"
            disabled={saving}
          />
          <input
            value={folder}
            placeholder="Folder"
            onChange={e => setFolder(e.target.value)}
            aria-label="Folder"
            disabled={saving}
          />
          <button onClick={saveNote} disabled={saving}>
            {saving ? "Saving..." : isNew ? "Create Note" : "Save Changes"}
          </button>
        </div>
        {!isNew && (
          <div style={{ marginTop: 14 }}>
            <h4>Attachments</h4>
            <input
              type="file"
              ref={attachInput}
              onChange={uploadAttachment}
              aria-label="Add attachment"
            />
            <ul>
              {attachments.map((att) => (
                <li key={att.id}>
                  <a href={`/attachments/${att.id}`} target="_blank" rel="noopener noreferrer">
                    {att.filename}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default NoteEditor;
