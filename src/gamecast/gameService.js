import { initialGame } from './gameStorage';

async function gameRequest(options = {}) {
  const response = await fetch('/api/games/session', {
    ...options,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(
      data?.msg || `Request failed (${response.status})`
    );

    error.status = response.status;
    throw error;
  }

  if (!data || !Array.isArray(data.history)) {
    throw new Error('Invalid game session response');
  }

  return data;
}

// Retrieve the authenticated user's game session.
export async function getGameSession(signal) {
  const data = await gameRequest({
    method: 'GET',
    signal,
  });

  return {
    currentGame: data.currentGame || initialGame,
    history: data.history,
  };
}

// Save the user's game session.
export function saveGameSession(session) {
  return gameRequest({
    method: 'PUT',
    body: JSON.stringify(session),
  });
}