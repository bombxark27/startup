
const KEY = 'disctrack.gamecast.v3';
const PREVIOUS_KEY = 'disctrack.gamecast.v2';
const FIRST_KEY = 'disctrack.gamecast.v1';

// Default game used when no saved game exists.
export const initialGame = {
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

// Validate the common game fields.
function validBase(game) {
  return game &&
    typeof game.teamOne === 'string' && game.teamOne.trim() &&
    typeof game.teamTwo === 'string' && game.teamTwo.trim() &&
    game.teamOne.trim().toLowerCase() !==
      game.teamTwo.trim().toLowerCase() &&
    typeof game.location === 'string' &&
    Number.isInteger(game.teamOneScore) &&
    game.teamOneScore >= 0 &&
    Number.isInteger(game.teamTwoScore) &&
    game.teamTwoScore >= 0 &&
    [game.teamOne, game.teamTwo].includes(game.possession) &&
    ['In Progress', 'Final'].includes(game.status) &&
    Number.isInteger(game.nextEventId) &&
    game.nextEventId >= 1 &&
    Array.isArray(game.updates) &&
    game.updates.every(
      event =>
        Number.isInteger(event?.id) &&
        typeof event.text === 'string'
    );
}

// Phase 4 adds player statistics.
function validGame(game) {
  return validBase(game) &&
    Number.isInteger(game.nextPlayerId) &&
    game.nextPlayerId >= 1 &&
    Array.isArray(game.players) &&
    game.players.every(player =>
      Number.isInteger(player?.id) &&
      typeof player.name === 'string' &&
      player.name.trim() &&
      [1, 2].includes(player.team) &&
      ['goals', 'assists', 'turnovers'].every(
        stat =>
          Number.isInteger(player[stat]) &&
          player[stat] >= 0
      )
    );
}

// Retrieve the current game from localStorage.
export function loadGame() {
  try {
    const stored = localStorage.getItem(KEY);

    if (stored) {
      const game = JSON.parse(stored);

      if (validGame(game)) {
        return game;
      }
    }

    // Migrate a game saved during Phase 3.
    const previous = localStorage.getItem(PREVIOUS_KEY);

    if (previous) {
      const game = JSON.parse(previous);

      if (validBase(game)) {
        return {
          ...game,
          players: [],
          nextPlayerId: 1,
        };
      }
    }

    // Support the original Phase 2 format.
    const first = localStorage.getItem(FIRST_KEY);

    if (first) {
      const game = JSON.parse(first);

      const migrated = {
        ...initialGame,
        teamOneScore: game.whiteScore,
        teamTwoScore: game.blackScore,
        possession: game.possession,
        status: game.status,
        nextEventId: game.nextEventId,
        updates: game.updates,
      };

      if (validGame(migrated)) {
        return migrated;
      }
    }
  } catch (error) {
    console.warn('Could not load saved game:', error);
  }

  return initialGame;
}

// Save changes to the current game.
export function saveGame(game) {
  try {
    localStorage.setItem(KEY, JSON.stringify(game));
  } catch (error) {
    console.warn('Could not save game:', error);
  }
}

// Add a new event to the play-by-play history.
export function addUpdate(game, text) {
  return {
    ...game,
    nextEventId: game.nextEventId + 1,
    updates: [
      { id: game.nextEventId, text },
      ...game.updates,
    ],
  };
}
