const { randomInt } = require('node:crypto');
const { getGameSession } = require('./gameRoutes');

// Temporary server-side room storage.
const rooms = new Map();

const CODE_CHARACTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

// Generate a unique six-character room code.
function generateRoomCode() {
  let code;

  do {
    code = '';

    for (let i = 0; i < 6; i++) {
      code += CODE_CHARACTERS[
        randomInt(CODE_CHARACTERS.length)
      ];
    }
  } while (rooms.has(code));

  return code;
}

// Return room information without exposing the host's ID.
function publicRoom(room) {
  return {
    code: room.code,
    gameId: room.gameId,
    name: room.name,
    host: room.host,
    createdAt: room.createdAt,
  };
}

// Retrieve the host's latest saved game.
function findRoomGame(room) {
  const session = getGameSession(room.hostId);

  if (session.currentGame?.id === room.gameId) {
    return session.currentGame;
  }

  return session.history.find(
    game => game.id === room.gameId
  ) || null;
}

// Only expose information needed by spectators.
function publicGame(game) {
  return {
    id: game.id,
    teamOne: game.teamOne,
    teamTwo: game.teamTwo,
    teamOneScore: game.teamOneScore,
    teamTwoScore: game.teamTwoScore,
    location: game.location,
    possession: game.possession,
    status: game.status,

    players: game.players.map(player => ({
      id: player.id,
      name: player.name,
      team: player.team,
      goals: player.goals,
      assists: player.assists,
      turnovers: player.turnovers,
    })),

    updates: game.updates.map(update => ({
      id: update.id,
      text: update.text,
    })),
  };
}

function registerRoomRoutes(apiRouter, verifyAuth) {

  // Retrieve rooms created by the authenticated user.
  apiRouter.get('/rooms', verifyAuth, (req, res) => {
    const myRooms = Array.from(rooms.values())
      .filter(room => room.hostId === req.user.id)
      .sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      )
      .map(publicRoom);

    res.set('Cache-Control', 'no-store');
    res.json(myRooms);
  });

  // Create a room for the user's current game.
  apiRouter.post('/rooms', verifyAuth, (req, res) => {
    const { gameId } = req.body || {};

    const session = getGameSession(req.user.id);
    const game = session.currentGame;

    if (!game || game.id === 'demo') {
      return res.status(400).json({
        msg: 'Create and save a custom game before creating a room.',
      });
    }

    if (gameId !== game.id) {
      return res.status(409).json({
        msg: 'Your game has not finished saving. Try again.',
      });
    }

    // Reuse an existing room for the same game.
    const existingRoom = Array.from(rooms.values())
      .find(room =>
        room.hostId === req.user.id &&
        room.gameId === game.id
      );

    if (existingRoom) {
      return res.json(publicRoom(existingRoom));
    }

    const room = {
      code: generateRoomCode(),
      gameId: game.id,
      hostId: req.user.id,
      host: req.user.name,
      name: `${game.teamOne} vs ${game.teamTwo}`,
      createdAt: new Date().toISOString(),
    };

    rooms.set(room.code, room);

    res.status(201).json(publicRoom(room));
  });

  // Join or refresh a spectator room.
  apiRouter.get('/rooms/:code', verifyAuth, (req, res) => {
    const code = req.params.code
      .trim()
      .toUpperCase();

    if (!/^[A-Z0-9]{6}$/.test(code)) {
      return res.status(400).json({
        msg: 'Invalid room code.',
      });
    }

    const room = rooms.get(code);

    if (!room) {
      return res.status(404).json({
        msg: 'Room not found.',
      });
    }

    const game = findRoomGame(room);

    if (!game) {
      return res.status(404).json({
        msg: 'The game associated with this room is unavailable.',
      });
    }

    res.set('Cache-Control', 'no-store');

    res.json({
      room: publicRoom(room),
      game: publicGame(game),
    });
  });
}

module.exports = {
  registerRoomRoutes,
};