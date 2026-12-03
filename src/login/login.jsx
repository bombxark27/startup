import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './login.css';

import {
  loginUser,
  registerUser,
} from '../authService';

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

export function Login({
  user,
  onLogin,
  onLogout,
  authLoading,
  logoutPending,
}) {
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const creatingAccount = mode === 'create';

  // Submit the registration or login request.
  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    setError('');

    if (
      creatingAccount &&
      (name.trim().length < 2 ||
        name.trim().length > 30)
    ) {
      setError(
        'Enter a display name between 2 and 30 characters.'
      );
      return;
    }

    if (
      creatingAccount &&
      password.length < 8
    ) {
      setError(
        'Your password must contain at least 8 characters.'
      );
      return;
    }

    setSubmitting(true);

    try {
      let authenticatedUser;

      if (creatingAccount) {
        authenticatedUser = await registerUser(
          name.trim(),
          email.trim(),
          password
        );
      } else {
        authenticatedUser = await loginUser(
          email.trim(),
          password
        );
      }

      onLogin(authenticatedUser);

      setName('');
      setEmail('');
      setPassword('');
      setError('');

      navigate('/gamecast');
    } catch (error) {
      setError(
        error.message || 'Authentication failed'
      );
    } finally {
      setSubmitting(false);
    }
  }

  // Switch between login and registration.
  function switchMode() {
    setMode(current =>
      current === 'login' ? 'create' : 'login'
    );

    setError('');
    setPassword('');
  }

  return (
    <main className="auth-layout">
      <ProjectIntro user={user} />

      {authLoading ? (
        <section className="auth-panel">
          <h2>Checking session...</h2>

          <p>
            Verifying your authentication status.
          </p>
        </section>
      ) : user ? (
        <section className="auth-panel">
          <h2>You are signed in</h2>

          <p>
            Welcome back, {user.name}.
          </p>

          <p>
            Signed in with {user.email}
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
            disabled={logoutPending}
          >
            {logoutPending
              ? 'Logging out...'
              : 'Log Out'}
          </button>
        </section>
      ) : (
        <form
          className="auth-panel"
          onSubmit={handleSubmit}
        >
          <h2>
            {creatingAccount
              ? 'Create Account'
              : 'Log In'}
          </h2>

          <p className="auth-explanation">
            {creatingAccount
              ? 'Create an account to start tracking ultimate frisbee games.'
              : 'Sign in to your DiscTrack account.'}
          </p>

          {/* Display name is only needed for registration. */}
          {creatingAccount && (
            <>
              <label htmlFor="auth-name">
                Display name
              </label>

              <input
                id="auth-name"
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
                disabled={submitting}
                required
              />
            </>
          )}

          <label htmlFor="auth-email">
            Email address
          </label>

          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={event => {
              setEmail(event.target.value);
              setError('');
            }}
            placeholder="you@example.com"
            disabled={submitting}
            required
          />

          <label htmlFor="auth-password">
            Password
          </label>

          <input
            id="auth-password"
            type="password"
            autoComplete={
              creatingAccount
                ? 'new-password'
                : 'current-password'
            }
            value={password}
            onChange={event => {
              setPassword(event.target.value);
              setError('');
            }}
            placeholder={
              creatingAccount
                ? 'At least 8 characters'
                : 'Enter your password'
            }
            minLength={
              creatingAccount ? 8 : undefined
            }
            disabled={submitting}
            required
          />

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
          >
            {submitting
              ? 'Please wait...'
              : creatingAccount
                ? 'Create Account'
                : 'Log In'}
          </button>

          <button
            type="button"
            className="auth-secondary"
            onClick={switchMode}
            disabled={submitting}
          >
            {creatingAccount
              ? 'Back to login'
              : 'Create an account instead'}
          </button>

        </form>
      )}
    </main>
  );
}