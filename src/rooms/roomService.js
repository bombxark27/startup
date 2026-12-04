async function roomRequest(path = '', options = {}) {
  const response = await fetch(`/api/rooms${path}`, {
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

  if (!data) {
    throw new Error('Invalid response from room service');
  }

  return data;
}

// Retrieve rooms created by the current user.
export function getRooms(signal) {
  return roomRequest('', {
    method: 'GET',
    signal,
  });
}

// Create a room for the current game.
export function createGameRoom(gameId) {
  return roomRequest('', {
    method: 'POST',
    body: JSON.stringify({ gameId }),
  });
}

// Retrieve room information and its latest scoreboard.
export function getRoom(code, signal) {
  return roomRequest(
    `/${encodeURIComponent(code)}`,
    {
      method: 'GET',
      signal,
    }
  );
}