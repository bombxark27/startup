import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './login.css';

const GITHUB_URL = 'https://github.com/bombxark27/startup';

// Shared information displayed on the Home page.
function ProjectIntro({ user }) {
  return (
    <div className="auth-intro">
      <h1>
        {user
          ? `Welcome back, ${user.name}!`
          : 'Welcome to DiscTrack'}
      </h1>

      <p>
        Create ultimate frisbee matchups, record points
        and player stats, and review saved games from
        one place.
      </p>

      <p className="auth-creator">
        Created by Shan Leung-Choi
      </p>

      <a
        className="auth-github-link"
        href={GITHUB_URL}
        target="_blank"
        rel="noopener noreferrer"
      >
        View DiscTrack on GitHub
      </a>
    </div>
  );
}

export function Login({ user, onLogin, onLogout }) {
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(event) {
    event.preventDefault();

    const trimmedName = name.trim();

    if (trimmedName.length < 2 ||
        trimmedName.length > 30) {
      setError(
        'Enter a display name between 2 and 30 characters.'
      );
      return;
    }

    onLogin(trimmedName);
    setName('');
    setError('');

    navigate('/gamecast');
  }

  return (
    <main className="auth-layout">
      <ProjectIntro user={user} />

      {user ? (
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
      ) : (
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
            onChange={event => {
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
              setMode(current =>
                current === 'login'
                  ? 'create'
                  : 'login'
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
            Demo users on this browser share saved games.
            Real authentication comes in a later deliverable.
          </p>
        </form>
      )}
    </main>
  );
}