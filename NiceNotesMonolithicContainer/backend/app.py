"""
Main backend Flask API for Nice Notes Monolithic Container.

Features:
- Authentication (register, login, logout, session)
- Note CRUD (text, multimedia, attachments)
- Tagging, Folders, Version History
- Search, sync, offline & cloud options
- User settings/profile
- Accessibility, error handling
- SQLite local store (one DB per user)
"""

import os
import sqlite3
import uuid
from flask import Flask, request, jsonify, send_from_directory, g
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
from functools import wraps

# Constants and config
DATABASE = os.path.join(os.path.dirname(__file__), "nn_monolithic.sqlite3")
ATTACHMENT_DIR = os.path.join(os.path.dirname(__file__), "attachments")
if not os.path.isdir(ATTACHMENT_DIR):
    os.makedirs(ATTACHMENT_DIR)

app = Flask(__name__)
CORS(app)
app.config['SECRET_KEY'] = 'changeme-please'  # For production, use env value

# === DB HELPERS ===
def get_db():
    db = getattr(g, '_database', None)
    if db is None:
        db = g._database = sqlite3.connect(DATABASE)
        db.row_factory = sqlite3.Row
    return db

@app.teardown_appcontext
def close_connection(exception):
    db = getattr(g, '_database', None)
    if db is not None:
        db.close()

def init_db():
    db = get_db()
    # Basic schema for users, notes, attachments, tags, settings, history
    with open(os.path.join(os.path.dirname(__file__), "schema.sql"), "r") as f:
        db.cursor().executescript(f.read())
    db.commit()

# === UTILS ===
def query_db(query, args=(), one=False):
    cur = get_db().execute(query, args)
    rv = cur.fetchall()
    cur.close()
    return (rv[0] if rv else None) if one else rv

def execute_db(query, args=()):
    db = get_db()
    cur = db.execute(query, args)
    db.commit()
    return cur.lastrowid

def require_auth(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('X-Session-Token')
        if not token:
            return jsonify({'error': 'Session required'}), 401
        user = query_db('SELECT id, username FROM users WHERE session_token = ?', [token], one=True)
        if not user:
            return jsonify({'error': 'Invalid session'}), 401
        g.current_user = user
        return f(*args, **kwargs)
    return decorated

# === ENDPOINTS ===

# PUBLIC_INTERFACE
@app.route('/api/init', methods=['POST'])
def initialize_db():
    """Initialize DB - development only. Remove in production."""
    try:
        init_db()
        return jsonify({'message': 'Database initialized.'})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# PUBLIC_INTERFACE
@app.route('/api/register', methods=['POST'])
def register():
    """Register new user."""
    data = request.json
    if not data.get('username') or not data.get('password'):
        return jsonify({'error': 'Missing username/password'}), 400
    if query_db("SELECT id FROM users WHERE username=?", [data['username']], one=True):
        return jsonify({'error': 'Username exists'}), 409
    password_hash = generate_password_hash(data['password'])
    token = str(uuid.uuid4())
    execute_db("INSERT INTO users (username, password_hash, session_token) VALUES (?, ?, ?)",
               (data['username'], password_hash, token))
    return jsonify({'message': 'User registered', 'session_token': token})

# PUBLIC_INTERFACE
@app.route('/api/login', methods=['POST'])
def login():
    """Login, return session token."""
    data = request.json
    user = query_db("SELECT * FROM users WHERE username=?", [data.get('username')], one=True)
    if user and check_password_hash(user['password_hash'], data.get('password', '')):
        token = str(uuid.uuid4())
        execute_db("UPDATE users SET session_token=? WHERE id=?",
                   (token, user['id']))
        return jsonify({'session_token': token})
    return jsonify({'error': 'Invalid credentials'}), 401

# PUBLIC_INTERFACE
@app.route('/api/logout', methods=['POST'])
@require_auth
def logout():
    """Invalidate current session."""
    token = request.headers.get('X-Session-Token')
    execute_db("UPDATE users SET session_token=NULL WHERE session_token=?", (token,))
    return jsonify({'message': 'Logged out'})

# PUBLIC_INTERFACE
@app.route('/api/user/settings', methods=['GET', 'POST'])
@require_auth
def user_settings():
    """Get or update user settings (theme, accessibility, sync)."""
    if request.method == 'GET':
        row = query_db("SELECT settings_json FROM users WHERE id=?", (g.current_user['id'],), one=True)
        return jsonify({'settings': row['settings_json'] if row and row['settings_json'] else "{}"})
    else:
        data = request.json
        execute_db("UPDATE users SET settings_json=? WHERE id=?", (data.get('settings', '{}'), g.current_user['id']))
        return jsonify({'message': 'Settings updated'})

# Note CRUD + preview
# PUBLIC_INTERFACE
@app.route('/api/notes', methods=['GET', 'POST'])
@require_auth
def notes():
    """List or create notes."""
    if request.method == 'GET':
        notes = query_db("""
            SELECT id, title, content, created_at, modified_at, tags, folder, has_attachments
            FROM notes WHERE user_id=? ORDER BY modified_at DESC
        """, (g.current_user['id'],))
        res = [dict(n) for n in notes]
        return jsonify({'notes': res})

    # POST - create note
    data = request.json
    note_id = execute_db(
        """INSERT INTO notes (user_id, title, content, created_at, modified_at, tags, folder, has_attachments)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
        (g.current_user['id'],
         data.get('title', ''), data.get('content', ''), datetime.utcnow(),
         datetime.utcnow(), data.get('tags', ''), data.get('folder', ''), 0))
    return jsonify({'note_id': note_id})

# PUBLIC_INTERFACE
@app.route('/api/notes/<int:note_id>', methods=['GET', 'PUT', 'DELETE'])
@require_auth
def note_detail(note_id):
    """Get, update, or delete one note."""
    if request.method == 'GET':
        note = query_db("SELECT * FROM notes WHERE id=? AND user_id=?", (note_id, g.current_user['id']), one=True)
        return jsonify({'note': dict(note)}) if note else (jsonify({'error': 'Not found'}), 404)
    elif request.method == 'PUT':
        data = request.json
        old_note = query_db("SELECT * FROM notes WHERE id=? AND user_id=?", (note_id, g.current_user['id']), one=True)
        if not old_note:
            return jsonify({'error': 'Not found'}), 404
        # Save version history (for rollback)
        execute_db("INSERT INTO note_history (note_id, content, timestamp) VALUES (?, ?, ?)",
                   (note_id, old_note['content'], datetime.utcnow()))
        # Update note
        execute_db("""UPDATE notes SET title=?, content=?, modified_at=?, tags=?, folder=?
                      WHERE id=? AND user_id=?""",
                   (data.get('title', ''), data.get('content', ''), datetime.utcnow(),
                    data.get('tags', ''), data.get('folder', ''), note_id, g.current_user['id']))
        return jsonify({'message': 'Note updated'})
    else:
        # Delete
        execute_db("DELETE FROM notes WHERE id=? AND user_id=?", (note_id, g.current_user['id']))
        execute_db("DELETE FROM note_history WHERE note_id=?", (note_id,))
        return jsonify({'message': 'Note deleted'})

# PUBLIC_INTERFACE
@app.route('/api/notes/<int:note_id>/attachments', methods=['POST', 'GET'])
@require_auth
def note_attachments(note_id):
    """Add or list attachments for a note."""
    # POST = upload, GET = list
    # Verify note belongs to user
    note = query_db("SELECT * FROM notes WHERE id=? AND user_id=?", (note_id, g.current_user['id']), one=True)
    if not note:
        return jsonify({'error': 'Note not found'}), 404

    if request.method == 'POST':
        if 'file' not in request.files:
            return jsonify({'error': 'No file included'}), 400
        file = request.files['file']
        fname = f"{uuid.uuid4()}_{file.filename}"
        file.save(os.path.join(ATTACHMENT_DIR, fname))
        execute_db("INSERT INTO attachments (note_id, filename, stored_name) VALUES (?, ?, ?)",
                   (note_id, file.filename, fname))
        execute_db("UPDATE notes SET has_attachments=1 WHERE id=?", (note_id,))
        return jsonify({'message': 'Attachment uploaded'})

    # GET (list)
    rows = query_db("SELECT id, filename FROM attachments WHERE note_id=?", (note_id,))
    return jsonify({'attachments': [dict(x) for x in rows]})

# PUBLIC_INTERFACE
@app.route('/api/attachments/<int:att_id>', methods=['GET'])
@require_auth
def get_attachment(att_id):
    """Download/display an attachment."""
    att = query_db("SELECT * FROM attachments WHERE id=?", (att_id,), one=True)
    if not att:
        return jsonify({'error': 'Attachment not found'}), 404
    return send_from_directory(ATTACHMENT_DIR, att['stored_name'], as_attachment=True, attachment_filename=att['filename'])

# PUBLIC_INTERFACE
@app.route('/api/search', methods=['GET'])
@require_auth
def search_notes():
    """Search notes by keyword; optionally filter by tags/folder."""
    q = request.args.get('q', '')
    tag = request.args.get('tag', '')
    folder = request.args.get('folder', '')
    sql = "SELECT * FROM notes WHERE user_id=?"
    args = [g.current_user['id']]
    if q:
        sql += " AND (title LIKE ? OR content LIKE ?)"
        args.extend([f"%{q}%", f"%{q}%"])
    if tag:
        sql += " AND tags LIKE ?"
        args.append(f"%{tag}%")
    if folder:
        sql += " AND folder=?"
        args.append(folder)
    sql += " ORDER BY modified_at DESC"
    rows = query_db(sql, args)
    return jsonify({'results': [dict(x) for x in rows]})

# PUBLIC_INTERFACE
@app.route('/api/notes/<int:note_id>/history', methods=['GET', 'POST'])
@require_auth
def note_history(note_id):
    """Get or restore note version history."""
    if request.method == 'GET':
        rows = query_db("SELECT id, content, timestamp FROM note_history WHERE note_id=? ORDER BY timestamp DESC", [note_id])
        return jsonify({'history': [dict(r) for r in rows]})
    else:
        # POST - restore previous version
        hist_id = request.json.get('history_id')
        hist = query_db("SELECT * FROM note_history WHERE id=? AND note_id=?", (hist_id, note_id), one=True)
        if not hist:
            return jsonify({'error': 'History entry not found'}), 404
        # Restore content
        execute_db("UPDATE notes SET content=?, modified_at=? WHERE id=?", (hist['content'], datetime.utcnow(), note_id))
        return jsonify({'message': 'Note restored'})

# PUBLIC_INTERFACE
@app.route('/api/tags', methods=['GET', 'POST'])
@require_auth
def tags():
    """Get all tags or add a new tag (global per user)."""
    if request.method == 'GET':
        notes = query_db("SELECT tags FROM notes WHERE user_id=?", (g.current_user['id'],))
        tags_set = set()
        for row in notes:
            if row['tags']:
                tags_set.update(tag.strip() for tag in row['tags'].split(','))
        return jsonify({'tags': sorted([t for t in tags_set if t])})
    else:
        # Tags are implicit by note usage, but could provide additional suggestions ("smart suggestion")
        # Not implemented
        return jsonify({'message': 'Use tags in your notes. Suggestions coming soon.'})

# PUBLIC_INTERFACE
@app.route('/api/sync', methods=['POST'])
@require_auth
def sync():
    """Placeholder: Real-time or cloud sync endpoint (user-gated)."""
    # For now: respond with what would sync
    user_id = g.current_user['id']
    notes = query_db("SELECT * FROM notes WHERE user_id=?", (user_id,))
    atts = query_db("SELECT * FROM attachments A INNER JOIN notes N ON A.note_id=N.id WHERE N.user_id=?", (user_id,))
    return jsonify({'sync_data': {'notes': [dict(n) for n in notes], 'attachments': [dict(a) for a in atts]}})

# --- Health and error route ----
# PUBLIC_INTERFACE
@app.route("/api/health", methods=['GET'])
def health():
    """Health/status check endpoint."""
    return jsonify({'healthy': True, 'timestamp': datetime.utcnow().isoformat()})

# === STATICS ===
@app.route('/attachments/<path:name>')
def serve_attachment(name):
    """Serve attachments for previewing (not download)."""
    return send_from_directory(ATTACHMENT_DIR, name, as_attachment=False)

if __name__ == "__main__":
    import sys
    if "initdb" in sys.argv:
        with app.app_context():
            init_db()
        print("DB initialized.")
    else:
        app.run(host="0.0.0.0", port=5000, debug=True)
