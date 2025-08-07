import React, { useState } from "react";

/**
 * Authentication screen for login/register
 */
// PUBLIC_INTERFACE
function AuthScreen({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    setLoading(true);
    setError("");
    const endpoint = "/api/" + (isRegister ? "register" : "login");
    try {
      const resp = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await resp.json();
      if (resp.ok && data.session_token) {
        onLogin(data.session_token, username);
      } else {
        setError(data.error || "Auth failed");
      }
    } catch (e) {
      setError("Connection failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ marginTop: 32 }}>
      <h2>{isRegister ? "Register" : "Login"}</h2>
      <div style={{ display: "flex", flexDirection: "column", maxWidth: 260, margin: "0 auto", gap: 12 }}>
        <input
          type="text"
          placeholder="Username"
          aria-label="Username"
          value={username}
          autoComplete="username"
          onChange={(e) => setUsername(e.target.value)}
          disabled={loading}
        />
        <input
          type="password"
          placeholder="Password"
          aria-label="Password"
          value={password}
          autoComplete={isRegister ? "new-password" : "current-password"}
          onChange={(e) => setPassword(e.target.value)}
          disabled={loading}
        />
        {error && <span style={{ color: "crimson" }}>{error}</span>}
        <button onClick={handleAuth} disabled={loading || !username || !password}>
          {loading ? "Please wait..." : isRegister ? "Register" : "Login"}
        </button>
        <button
          type="button"
          onClick={() => setIsRegister((r) => !r)}
          style={{ background: "none", color: "#007bff", border: "none", textDecoration: "underline", marginTop: 4 }}
        >
          {isRegister
            ? "Already have an account? Login"
            : "New here? Register"}
        </button>
      </div>
    </div>
  );
}

export default AuthScreen;
