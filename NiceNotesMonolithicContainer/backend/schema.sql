-- SQLite schema for Nice Notes (one DB, one user table but multi-user ok)
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    session_token TEXT,
    settings_json TEXT
);

CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT,
    content TEXT,
    created_at TEXT,
    modified_at TEXT,
    tags TEXT,
    folder TEXT,
    has_attachments INTEGER DEFAULT 0,
    FOREIGN KEY(user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS note_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    note_id INTEGER NOT NULL,
    content TEXT,
    timestamp TEXT,
    FOREIGN KEY(note_id) REFERENCES notes(id)
);

CREATE TABLE IF NOT EXISTS attachments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    note_id INTEGER NOT NULL,
    filename TEXT,
    stored_name TEXT,
    FOREIGN KEY(note_id) REFERENCES notes(id)
);

-- Add indices for performance
CREATE INDEX IF NOT EXISTS idx_user_id ON notes(user_id);
CREATE INDEX IF NOT EXISTS idx_note_id ON note_history(note_id);
CREATE INDEX IF NOT EXISTS idx_note_att ON attachments(note_id);
