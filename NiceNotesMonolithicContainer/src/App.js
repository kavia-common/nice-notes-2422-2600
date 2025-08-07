import React, { useState, useEffect } from 'react';
import './App.css';
import NotesApp from './components/NotesApp';

// PUBLIC_INTERFACE
function App() {
  // Theme from localStorage/settings: for simplicity
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
  };

  return (
    <div className="App">
      <button 
        className="theme-toggle" 
        onClick={toggleTheme}
        aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
      >
        {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
      </button>
      <main>
        <NotesApp />
      </main>
    </div>
  );
}

export default App;
