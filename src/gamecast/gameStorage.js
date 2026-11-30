
 // Temporary browser storage until we have a backend and database.
const STORAGE_KEY = 'disctrack.games.v4';
const V3_KEY = 'disctrack.gamecast.v3';
const V2_KEY = 'disctrack.gamecast.v2';
const V1_KEY = 'disctrack.gamecast.v1';

export const initialGame = {
  id: 'demo',
  createdAt: null,
  teamOne: 'Team White',
  teamTwo: 'Team Black',
  location: 'Provo, UT',
  teamOneScore: 6,
  teamTwoScore: 7,
  possession: 'Team Black',
  status: 'In Progress',
  nextEventId: 4,
  updates: [
    { id: 3, text: 'Team White scored! Score is now 6-7.' },
    { id: 2, text: 'Joe recorded an assist.' },
    { id: 1, text: 'Team Black gained possession.' },
  ],
  players: [],
  nextPlayerId: 1,
};

function makeId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`;
}

// Validate browser data before putting it into React state.
function validGame(game) {
  return game !== null && typeof game === 'object' &&
    typeof game.id === 'string' && game.id.length > 0 &&
    typeof game.teamOne === 'string' && game.teamOne.trim() &&
    typeof game.teamTwo === 'string' && game.teamTwo.trim() &&
    game.teamOne.trim().toLowerCase() !== game.teamTwo.trim().toLowerCase() &&
    typeof game.location === 'string' &&
    Number.isInteger(game.teamOneScore) && game.teamOneScore >= 0 &&
    Number.isInteger(game.teamTwoScore) && game.teamTwoScore >= 0 &&
    [game.teamOne, game.teamTwo].includes(game.possession) &&
    ['In Progress', 'Final'].includes(game.status) &&
    Number.isInteger(game.nextEventId) && game.nextEventId >= 1 &&
    Array.isArray(game.updates) && game.updates.every(
      event => Number.isInteger(event?.id) && typeof event.text === 'string'
    ) &&
    Number.isInteger(game.nextPlayerId) && game.nextPlayerId >= 1 &&
    Array.isArray(game.players) && game.players.every(player =>
      Number.isInteger(player?.id) &&
      typeof player.name === 'string' && player.name.trim() &&
      [1, 2].includes(player.team) &&
      ['goals', 'assists', 'turnovers'].every(stat =>
        Number.isInteger(player[stat]) && player[stat] >= 0
      )
    );
}

function upgradeOldGame(game) {
  return {
    ...game,
    id: makeId(),
    createdAt: null, // Older versions never recorded the game date.
    players: game.players || [],
    nextPlayerId: game.nextPlayerId || 1,
  };
}

// Add or replace a saved snapshot, using a stable game ID.
export function addToHistory(history, game) {
  if (game.id === 'demo') return history;

  const snapshot = {
    ...game,
    archivedAt: new Date().toISOString(),
    players: game.players.map(player => ({ ...player })),
    updates: game.updates.map(update => ({ ...update })),
  };

  return [snapshot, ...history.filter(item => item.id !== game.id)];
}

export function loadSession() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const session = JSON.parse(stored);
      if (
        session && validGame(session.currentGame) &&
        Array.isArray(session.history) && session.history.every(validGame)
      ) {
        return session;
      }
    }

    // Convert the Phase 4 active game to the new session format.
    const v3 = localStorage.getItem(V3_KEY);
    if (v3) {
      const previous = JSON.parse(v3);
      const upgraded = upgradeOldGame(previous);
      if (validGame(upgraded)) {
        return {
          currentGame: upgraded,
          history: upgraded.status === 'Final'
            ? addToHistory([], upgraded) : [],
        };
      }
    }

    // Keep custom team names and scores from Phase 3.
    const v2 = localStorage.getItem(V2_KEY);
    if (v2) {
      const upgraded = upgradeOldGame(JSON.parse(v2));
      if (validGame(upgraded)) {
        return {
          currentGame: upgraded,
          history: upgraded.status === 'Final'
            ? addToHistory([], upgraded) : [],
        };
      }
    }

    // Convert the original Phase 2 score format if needed.
    const v1 = localStorage.getItem(V1_KEY);
    if (v1) {
      const previous = JSON.parse(v1);
      const upgraded = {
        ...initialGame,
        id: makeId(),
        teamOneScore: previous.whiteScore,
        teamTwoScore: previous.blackScore,
        possession: previous.possession,
        status: previous.status,
        nextEventId: previous.nextEventId,
        updates: previous.updates,
      };
      if (validGame(upgraded)) {
        return {
          currentGame: upgraded,
          history: upgraded.status === 'Final'
            ? addToHistory([], upgraded) : [],
        };
      }
    }
  } catch (error) {
    console.warn('Could not load DiscTrack games:', error);
  }

  return { currentGame: initialGame, history: [] };
}

export function saveSession(session) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch (error) {
    console.warn('Could not save DiscTrack games:', error);
  }
}

export function createGame(teamOne, teamTwo, location) {
  return {
    ...initialGame,
    id: makeId(),
    createdAt: new Date().toISOString(),
    teamOne,
    teamTwo,
    location,
    teamOneScore: 0,
    teamTwoScore: 0,
    possession: teamOne,
    status: 'In Progress',
    nextEventId: 2,
    updates: [{ id: 1, text: `New game started: ${teamOne} vs ${teamTwo}.` }],
    players: [],
    nextPlayerId: 1,
  };
}

export function addUpdate(game, text) {
  return {
    ...game,
    nextEventId: game.nextEventId + 1,
    updates: [{ id: game.nextEventId, text }, ...game.updates],
  };
}
