
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './login.css';

export function Login({ user, onLogin, onLogout }) {
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(event) {
    event.preventDefault();

    const trimmedName = name.trim();

    if (trimmedName.length < 2 || trimmedName.length > 30) {
      setError('Enter a display name between 2 and 30 characters.');
      return;
    }

    onLogin(trimmedName);

    setName('');
    setError('');

    // Take the user to the Gamecast page.
    navigate('/gamecast');
  }

  // Display this page when a user is already logged in.
  if (user) {
    return (
      <main className="auth-layout">
        <h1>
          Welcome back to DiscTrack, {user.name}!
        </h1>

        <section className="auth-panel">
          <h2>You are signed in</h2>

          <p>
            Your demo session is saved in this browser.
          </p>

          <Link
            className="auth-action-link"
            to="/gamecast"
          >
            Go to Gamecast
          </Link>

          <button
            type="button"
            className="auth-secondary"
            onClick={onLogout}
          >
            Log Out
          </button>
        </section>
      </main>
    );
  }

  // Display this form when no user is logged in.
  return (
    <main className="auth-layout">
      <h1>Welcome to DiscTrack</h1>

      <form
        className="auth-panel"
        onSubmit={handleSubmit}
      >
        <h2>
          {mode === 'login'
            ? 'Demo Login'
            : 'Create Demo Profile'}
        </h2>

        <p className="auth-explanation">
          {mode === 'login'
            ? 'Enter a name to continue tracking games.'
            : 'Choose a display name for your local demo profile.'}
        </p>

        <label htmlFor="demo-name">
          Display name
        </label>

        <input
          id="demo-name"
          type="text"
          autoComplete="nickname"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError('');
          }}
          placeholder="e.g. Alex"
          minLength={2}
          maxLength={30}
          required
        />

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit">
          {mode === 'login'
            ? 'Log In'
            : 'Create Demo Profile'}
        </button>

        <button
          type="button"
          className="auth-secondary"
          onClick={() => {
            setMode(
              mode === 'login' ? 'create' : 'login'
            );
            setError('');
          }}
        >
          {mode === 'login'
            ? 'Create a demo profile instead'
            : 'Back to demo login'}
        </button>

        <p className="auth-disclaimer">
          This is a mock login for React Part 2.
          No password or real account is used.
          Game data is shared by demo users in
          this browser; real authentication comes
          in a later deliverable.
        </p>
      </form>
    </main>
  );
}