# Nice Notes Monolithic Container

A self-contained notes app with:

- React web frontend (web)
- Flutter mobile frontend (cross-platform)
- Flask backend (local server API)
- SQLite persistence (local, per-user)
- Feature-rich notes: rich text, media, attachments, search, suggestions
- Secure authentication, settings, accessibility, offline/real-time sync

## Structure

- `backend/`   — Flask API app (runs at http://localhost:5000)
- `frontend_flutter/` — Flutter mobile app
- `src/` — React web app (main app for web)
- `attachments/` — Saved note attachments

## Setup

1. **Backend**  
   ```
   cd backend
   pip install -r requirements.txt
   python app.py initdb
   python app.py
   ```

2. **Web Frontend**  
   ```
   npm install
   npm start
   ```

3. **Flutter Mobile Frontend**  
   ```
   cd frontend_flutter
   flutter pub get
   flutter run
   ```

## User Guide

- Web UI: http://localhost:3000  
- Flutter: Connects to API at http://localhost:5000

## Notes

- All data is local (SQLite). Cloud sync is optional (not enabled by default).
- No external API exposure.

## Features

- Create, edit, organize, tag notes
- Attach images and files
- Search notes, smart suggestions (planned)
- Secure authentication, user settings
- Accessibility, error handling, offline support

---

**KAVIA Monolithic Fullstack Template: React + Flutter + Flask + SQLite**
