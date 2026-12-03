const gameSessions = new Map();

function nonEmptyString(value) {
  return typeof value === 'string' &&
    value.trim().length > 0;
}

function nonNegativeInteger(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function positiveInteger(value) {
  return Number.isSafeInteger(value) && value >= 1;
}

// Validate individual player statistics.
function validPlayer(player) {
  return player &&
    positiveInteger(player.id) &&
    nonEmptyString(player.name) &&
    [1, 2].includes(player.team) &&
    nonNegativeInteger(player.goals) &&
    nonNegativeInteger(player.assists) &&
    nonNegativeInteger(player.turnovers);
}

// Validate play-by-play events.
function validEvent(event) {
  return event &&
    positiveInteger(event.id) &&
    typeof event.text === 'string';
}

// Validate a game before storing it.
function validGame(game) {
  return game &&
    typeof game === 'object' &&
    !Array.isArray(game) &&
    nonEmptyString(game.id) &&
    nonEmptyString(game.teamOne) &&
    nonEmptyString(game.teamTwo) &&
    game.teamOne.trim().toLowerCase() !==
      game.teamTwo.trim().toLowerCase() &&
    typeof game.location === 'string' &&
    nonNegativeInteger(game.teamOneScore) &&
    nonNegativeInteger(game.teamTwoScore) &&
    [game.teamOne, game.teamTwo].includes(game.possession) &&
    ['In Progress', 'Final'].includes(game.status) &&
    positiveInteger(game.nextEventId) &&
    Array.isArray(game.updates) &&
    game.updates.every(validEvent) &&
    positiveInteger(game.nextPlayerId) &&
    Array.isArray(game.players) &&
    game.players.every(validPlayer);
}

// Validate the current game and saved history.
function validSession(session) {
  return session &&
    validGame(session.currentGame) &&
    Array.isArray(session.history) &&
    session.history.every(validGame);
}

// Retrieve a user's game session.
function getGameSession(userId) {
  return gameSessions.get(userId) || {
    currentGame: null,
    history: [],
  };
}

// Register game-related API endpoints.
function registerGameRoutes(apiRouter, verifyAuth) {

  // Retrieve the authenticated user's games.
  apiRouter.get('/games/session', verifyAuth, (req, res) => {
    res.set('Cache-Control', 'no-store');

    res.json(getGameSession(req.user.id));
  });

  // Save the authenticated user's games.
  apiRouter.put('/games/session', verifyAuth, (req, res) => {
    if (!validSession(req.body)) {
      return res.status(400).json({
        msg: 'Invalid game session data',
      });
    }

    const session = {
      currentGame: req.body.currentGame,
      history: req.body.history,
    };

    gameSessions.set(req.user.id, session);

    res.json(session);
  });
}

module.exports = {
  registerGameRoutes,
  getGameSession,
};