import React, { useState } from "react";
import AuthScreen from "./auth/AuthScreen";
import NoteListScreen from "./notes/NoteListScreen";
import SettingsScreen from "./settings/SettingsScreen";

/**
 * The high-level container for the web app.
 * Handles navigation and session.
 */
// PUBLIC_INTERFACE
function NotesApp() {
  const [sessionToken, setSessionToken] = useState(
    localStorage.getItem("session_token") || null
  );
  const [activeScreen, setActiveScreen] = useState("notes"); // notes/settings
  const [user, setUser] = useState(null);

  const handleLogin = (token, username) => {
    setSessionToken(token);
    setUser(username);
    localStorage.setItem("session_token", token);
  };
  const handleLogout = () => {
    setSessionToken(null);
    setUser(null);
    localStorage.removeItem("session_token");
    setActiveScreen("auth");
  };

  // If not logged in, show auth
  if (!sessionToken) {
    return <AuthScreen onLogin={handleLogin} />;
  }

  // Show notes or settings
  return (
    <div>
      <nav style={{ display: "flex", gap: 16, justifyContent: "center", margin: 12 }}>
        <button onClick={() => setActiveScreen("notes")}>Notes</button>
        <button onClick={() => setActiveScreen("settings")}>Settings</button>
        <button onClick={handleLogout}>Logout</button>
      </nav>
      {activeScreen === "notes" && <NoteListScreen sessionToken={sessionToken} />}
      {activeScreen === "settings" && <SettingsScreen sessionToken={sessionToken} />}
    </div>
  );
}

export default NotesApp;
