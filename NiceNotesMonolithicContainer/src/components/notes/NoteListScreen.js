import React, { useState, useEffect } from "react";
import NoteEditor from "./NoteEditor";

/**
 * List notes, filter/search, open note editor.
 */
// PUBLIC_INTERFACE
function NoteListScreen({ sessionToken }) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeNote, setActiveNote] = useState(null);

  const fetchNotes = async (params = {}) => {
    setLoading(true);
    let url = "/api/notes";
    let q = [];
    if (search) q.push("q=" + encodeURIComponent(search));
    if (q.length) url = `/api/search?${q.join("&")}`;
    const resp = await fetch(url, {
      headers: { "X-Session-Token": sessionToken }
    });
    if (resp.ok) {
      const data = await resp.json();
      setNotes(data.notes || data.results || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchNotes();
    // eslint-disable-next-line
  }, []);

  const handleEdit = (note) => setActiveNote(note);
  const handleCloseEditor = (refresh) => {
    setActiveNote(null);
    if (refresh) fetchNotes();
  };
  const doSearch = (e) => {
    e.preventDefault();
    fetchNotes();
  };

  return (
    <div style={{ margin: "0 auto", maxWidth: 700, textAlign: "left" }}>
      <h2>Notes</h2>
      <form onSubmit={doSearch} style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        <input
          type="text"
          placeholder="Search notes..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          aria-label="Search notes"
        />
        <button type="submit">Search</button>
        <button
          type="button"
          onClick={() => setActiveNote({})}
          style={{ marginLeft: "auto" }}
        >+ New Note</button>
      </form>
      {loading && <p>Loading...</p>}
      {!loading && notes.length === 0 && <p>No notes found.</p>}
      {!loading && notes.length > 0 && (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {notes.map((n) => (
            <li key={n.id} style={{
              border: "1px solid #e9ecef", borderRadius: 5,
              marginBottom: 12, padding: 14, background: "#f5f5f7"
            }}>
              <strong style={{ fontSize: 18 }}>{n.title || "Untitled"}</strong>
              <div style={{ fontSize: 14, color: "#444", margin: "4px 0 10px" }}>
                {(n.content || "").slice(0, 80)}...
              </div>
              <small>
                {n.tags ? "Tags: " + n.tags : ""}
                {n.folder ? ` • Folder: ${n.folder}` : ""}
                {" • "}Last edit: {n.modified_at && new Date(n.modified_at).toLocaleString()}
              </small>
              <div>
                <button onClick={() => handleEdit(n)}>Open</button>
                <button
                  style={{ marginLeft: 8, color: "crimson" }}
                  onClick={async () => {
                    if (window.confirm("Delete this note?")) {
                      await fetch(`/api/notes/${n.id}`, {
                        method: "DELETE",
                        headers: { "X-Session-Token": sessionToken }
                      });
                      fetchNotes();
                    }
                  }}
                >Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {activeNote && <NoteEditor note={activeNote} sessionToken={sessionToken} onClose={handleCloseEditor} />}
    </div>
  );
}

export default NoteListScreen;
