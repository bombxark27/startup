import React, { useEffect, useState } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import './app.css';

import {
  BrowserRouter,
  NavLink,
  Route,
  Routes,
} from 'react-router-dom';

import { Login } from './login/login';
import { Gamecast } from './gamecast/gamecast';
import { Stats } from './stats/stats';
import { Rooms } from './rooms/rooms';
import { About } from './about/about';

import {
  getCurrentUser,
  logoutUser,
} from './authService';

import {
  GameSessionProvider,
  GameAccess,
} from './gamecast/gameSession';

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [logoutPending, setLogoutPending] = useState(false);

  // Restore an existing authentication session.
  useEffect(() => {
    const controller = new AbortController();

    async function restoreSession() {
      try {
        const currentUser = await getCurrentUser(
          controller.signal
        );

        if (!controller.signal.aborted) {
          setUser(currentUser);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setAuthError(
            'Unable to verify your session. ' +
            'Make sure the backend service is running.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setAuthLoading(false);
        }
      }
    }

    restoreSession();

    return () => controller.abort();
  }, []);

  // Update state after login or registration.
  function handleLogin(authenticatedUser) {
    setUser(authenticatedUser);
    setAuthError('');
  }

  // Invalidate the backend authentication session.
  async function handleLogout() {
    if (logoutPending) return;

    setLogoutPending(true);
    setAuthError('');

    try {
      await logoutUser();
      setUser(null);
    } catch (error) {
      setAuthError(
        error.message || 'Unable to log out'
      );
    } finally {
      setLogoutPending(false);
    }
  }

  return (
    <BrowserRouter>
      <div className="body">

        {/* Header and navigation */}
        <header className="site-header">
          <div className="header-content">
            <h1>DiscTrack</h1>

            <nav aria-label="Main navigation">
              <menu>
                <li>
                  <NavLink to="/">Home</NavLink>
                </li>

                <li>
                  <NavLink to="/gamecast">
                    Gamecast
                  </NavLink>
                </li>

                <li>
                  <NavLink to="/stats">Stats</NavLink>
                </li>

                <li>
                  <NavLink to="/rooms">Rooms</NavLink>
                </li>

                <li>
                  <NavLink to="/about">About</NavLink>
                </li>

                {user && (
                  <li>
                    <NavLink
                      to="/"
                      onClick={handleLogout}
                    >
                      {logoutPending
                        ? 'Logging out...'
                        : 'Log Out'}
                    </NavLink>
                  </li>
                )}
              </menu>
            </nav>

            <div
              className="pb-2 text-white"
              aria-live="polite"
            >
              {authLoading
                ? 'Checking session...'
                : user
                  ? `Signed in as: ${user.name}`
                  : 'Not signed in'}
            </div>

            {authError && (
              <div
                className="alert alert-danger"
                role="alert"
              >
                {authError}
              </div>
            )}
          </div>
        </header>

        {/* Shared server-backed game session */}
        <GameSessionProvider
          key={user?.id || 'guest'}
          user={user}
          authLoading={authLoading}
        >
          <Routes>
            <Route
              path="/"
              element={
                <Login
                  user={user}
                  onLogin={handleLogin}
                  onLogout={handleLogout}
                  authLoading={authLoading}
                  logoutPending={logoutPending}
                />
              }
            />

            <Route
              path="/gamecast"
              element={
                <GameAccess>
                  {({ session, setSession }) => (
                    <Gamecast
                      session={session}
                      setSession={setSession}
                    />
                  )}
                </GameAccess>
              }
            />

            <Route
              path="/stats"
              element={
                <GameAccess>
                  {({ session }) => (
                    <Stats session={session} />
                  )}
                </GameAccess>
              }
            />

            <Route
              path="/rooms"
              element={
                <GameAccess>
                  {({ session }) => (
                    <Rooms
                      user={user}
                      session={session}
                    />
                  )}
                </GameAccess>
              }
            />

            <Route
              path="/about"
              element={<About />}
            />

            <Route
              path="*"
              element={<NotFound />}
            />
          </Routes>
        </GameSessionProvider>

        {/* Footer */}
        <footer>
          <div className="container-fluid">
            <span>Shan Leung-Choi</span>

            <div>
              <a
                href="https://github.com/bombxark27/startup"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub
              </a>
            </div>
          </div>
        </footer>
      </div>
    </BrowserRouter>
  );
}

function NotFound() {
  return (
    <main>
      <h1>404: Page not found.</h1>
    </main>
  );
}