import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import { Link } from 'react-router-dom';

import {
  getGameSession,
  saveGameSession,
} from './gameService';

const GameSessionContext = createContext(null);

export function GameSessionProvider({
  user,
  authLoading,
  children,
}) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  const savedSession = useRef(null);

  // Load the authenticated user's games.
  useEffect(() => {
    if (!user) return;

    const controller = new AbortController();

    async function loadGames() {
      try {
        const data = await getGameSession(
          controller.signal
        );

        if (!controller.signal.aborted) {
          savedSession.current = data;
          setSession(data);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadGames();

    return () => controller.abort();
  }, [user?.id]);

  // Automatically save changes to the backend.
  useEffect(() => {
    if (
      !user ||
      !session ||
      saving ||
      saveError ||
      session === savedSession.current
    ) {
      return;
    }

    async function persistGames() {
      setSaving(true);

      try {
        await saveGameSession(session);

        savedSession.current = session;
      } catch (error) {
        setSaveError(error.message);
      } finally {
        setSaving(false);
      }
    }

    persistGames();
  }, [session, user?.id, saving, saveError]);

  const value = {
    user,
    authLoading,
    session,
    setSession,
    loading,
    loadError,
  };

  const unsavedChanges =
    session && session !== savedSession.current;

  return (
    <GameSessionContext.Provider value={value}>
      {user && session && (
        <div
          className="container py-2 small"
          aria-live="polite"
        >
          {saveError ? (
            <div className="alert alert-danger">
              Unable to save games: {saveError}

              <button
                type="button"
                className="btn btn-sm btn-outline-danger ms-2"
                onClick={() => setSaveError('')}
              >
                Retry
              </button>
            </div>
          ) : saving || unsavedChanges ? (
            <span className="text-muted">
              Saving game data...
            </span>
          ) : (
            <span className="text-success">
              Game data up to date
            </span>
          )}
        </div>
      )}

      {children}
    </GameSessionContext.Provider>
  );
}

// Prevent access to game pages until authentication
// and game loading have completed.
export function GameAccess({ children }) {
  const context = useContext(GameSessionContext);

  if (context.authLoading) {
    return (
      <main className="container py-4">
        <p>Checking your session...</p>
      </main>
    );
  }

  if (!context.user) {
    return (
      <main className="container py-4">
        <h2>Sign in required</h2>

        <p>
          Log in to create games and view
          your saved statistics.
        </p>

        <Link to="/">Go to login</Link>
      </main>
    );
  }

  if (context.loading) {
    return (
      <main className="container py-4">
        <p>Loading your games...</p>
      </main>
    );
  }

  if (context.loadError) {
    return (
      <main className="container py-4">
        <div className="alert alert-danger">
          Unable to load games: {context.loadError}
        </div>

        <button
          type="button"
          onClick={() => window.location.reload()}
        >
          Try Again
        </button>
      </main>
    );
  }

  if (!context.session) return null;

  return children(context);
}