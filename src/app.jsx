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

const USER_KEY = 'disctrack.demoUser.v1';

// Mock browser session, not secure authentication.
function loadDemoUser() {
  try {
    const saved = localStorage.getItem(USER_KEY);

    if (!saved) return null;

    const user = JSON.parse(saved);

    if (
      user &&
      typeof user.name === 'string' &&
      user.name.trim().length >= 2 &&
      user.name.length <= 30
    ) {
      return { name: user.name };
    }
  } catch (error) {
    console.warn('Unable to load demo user:', error);
  }

  return null;
}

export default function App() {
  const [user, setUser] = useState(loadDemoUser);

  // Persist the demo user session.
  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(
          USER_KEY,
          JSON.stringify(user)
        );
      } else {
        localStorage.removeItem(USER_KEY);
      }
    } catch (error) {
      console.warn('Unable to save demo user:', error);
    }
  }, [user]);

  function handleLogin(name) {
    setUser({ name });
  }

  function handleLogout() {
    setUser(null);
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
                  <NavLink to="/">
                    Home
                  </NavLink>
                </li>

                <li>
                  <NavLink to="/gamecast">
                    Gamecast
                  </NavLink>
                </li>

                <li>
                  <NavLink to="/stats">
                    Stats
                  </NavLink>
                </li>

                <li>
                  <NavLink to="/rooms">
                    Rooms
                  </NavLink>
                </li>

                <li>
                  <NavLink to="/about">
                    About
                  </NavLink>
                </li>

                {user && (
                  <li>
                    <NavLink
                      to="/"
                      onClick={handleLogout}
                    >
                      Log Out
                    </NavLink>
                  </li>
                )}
              </menu>
            </nav>

            <div
              className="pb-2 text-white"
              aria-live="polite"
            >
              {user
                ? `Demo user: ${user.name}`
                : 'Demo mode: not signed in'}
            </div>
          </div>
        </header>

        {/* Application routes */}
        <Routes>
          <Route
            path="/"
            element={
              <Login
                user={user}
                onLogin={handleLogin}
                onLogout={handleLogout}
              />
            }
          />

          <Route
            path="/gamecast"
            element={<Gamecast />}
          />

          <Route
            path="/stats"
            element={<Stats />}
          />

          <Route
            path="/rooms"
            element={<Rooms user={user} />}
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