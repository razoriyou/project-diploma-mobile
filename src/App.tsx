// ─────────────────────────────────────────────────────────────────────────────
// App.tsx — root of the SPA
//
// Responsibilities:
//   1. Wraps everything in antd ConfigProvider so the primary colour matches
//      our green brand (#1D9E75) across all antd components.
//   2. Reads the session-storage auth flag so a page refresh doesn't log out.
//   3. Conditionally renders LoginPage (unauthenticated) or ExpenseTracker
//      (authenticated) based on the `isLoggedIn` state.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState } from 'react';
import { ConfigProvider } from 'antd';
import LoginPage      from './components/LoginPage';
import ExpenseTracker from './components/ExpenseTracker';
import './App.css';

// ── Type alias for clarity ────────────────────────────────────────────────────
type AuthState = boolean;

// ── App component (functional — auth-switching logic is trivial enough) ───────
const App: React.FC = () => {
  // Initialise from sessionStorage so a browser refresh keeps the user logged in
  // within the same session. A new tab or closed browser clears the flag.
  const [isLoggedIn, setIsLoggedIn] = useState<AuthState>(
    () => sessionStorage.getItem('hh_auth') === '1',
  );

  // ── Arrow handlers ────────────────────────────────────────────────────────────

  /** Called by LoginPage when credentials are accepted. */
  const handleLogin = (): void => {
    setIsLoggedIn(true);
  };

  /** Called by ExpenseTracker's "Выйти" button. */
  const handleLogout = (): void => {
    sessionStorage.removeItem('hh_auth');
    setIsLoggedIn(false);
  };

  return (
    /*
      ConfigProvider overrides antd's global design tokens to match our brand.
      Any antd component (Button, Form, Input…) rendered below this provider
      will automatically use these values.
    */
    <ConfigProvider
      theme={{
        token: {
          colorPrimary:       '#1D9E75',   // green — matches --c1 in App.css
          colorError:         '#E24B4A',   // matches --cdanger
          borderRadius:       8,
          fontFamily:         'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        },
      }}
    >
      {isLoggedIn ? (
        <ExpenseTracker onLogout={handleLogout} />
      ) : (
        <LoginPage onLogin={handleLogin} />
      )}
    </ConfigProvider>
  );
};

export default App;
