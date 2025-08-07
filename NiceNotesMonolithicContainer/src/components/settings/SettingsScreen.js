import React, { useState, useEffect } from "react";

/**
 * User settings for theme, accessibility, and sync.
 */
// PUBLIC_INTERFACE
function SettingsScreen({ sessionToken }) {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/user/settings", {
      headers: { "X-Session-Token": sessionToken }
    })
      .then((resp) => resp.json())
      .then((data) => {
        try {
          setSettings(JSON.parse(data.settings) || {});
        } catch (e) {
          setSettings({});
        }
        setLoading(false);
      });
  }, [sessionToken]);

  const handleChange = (k, v) => setSettings((s) => ({ ...s, [k]: v }));

  const handleSave = () => {
    setMsg("Saving...");
    fetch("/api/user/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Session-Token": sessionToken },
      body: JSON.stringify({ settings: JSON.stringify(settings) })
    }).then(() => setMsg("Saved!"));
  };

  if (loading) return <p>Loading settings...</p>;

  return (
    <div style={{ margin: "0 auto", maxWidth: 400 }}>
      <h3>Settings</h3>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <label>
            <input
              type="checkbox"
              checked={!!settings.dark_mode}
              onChange={e => handleChange("dark_mode", e.target.checked)}
            />
            Enable dark mode
          </label>
        </div>
        <div>
          <label>
            <input
              type="checkbox"
              checked={!!settings.high_contrast}
              onChange={e => handleChange("high_contrast", e.target.checked)}
            />
            High contrast (accessibility)
          </label>
        </div>
        <div>
          <label>
            <input
              type="checkbox"
              checked={!!settings.offline_mode}
              onChange={e => handleChange("offline_mode", e.target.checked)}
            />
            Offline mode (use app with no network)
          </label>
        </div>
        <div>
          <label>
            <input
              type="checkbox"
              checked={!!settings.cloud_sync}
              onChange={e => handleChange("cloud_sync", e.target.checked)}
              disabled={true}
            />
            Cloud sync (future/optional)
          </label>
          <div style={{ color: "gray", fontSize: 12, marginLeft: 32 }}>
            For privacy, sync is disabled by default. Cloud sync is optional and user-controlled.
          </div>
        </div>
        <button onClick={handleSave}>Save settings</button>
        {msg && <div style={{ color: "green" }}>{msg}</div>}
      </div>
    </div>
  );
}

export default SettingsScreen;
