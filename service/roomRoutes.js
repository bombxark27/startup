const { randomInt } = require('node:crypto');
const DB = require('./database');

const CODE_CHARACTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

// Generate a candidate code; MongoDB's unique index prevents collisions.
function generateRoomCode() {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARACTERS[randomInt(CODE_CHARACTERS.length)];
  }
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
async function findRoomGame(room) {
  const session = await DB.getGameSession(room.hostId);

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
  apiRouter.get('/rooms', verifyAuth, async (req, res) => {
    const myRooms = (await DB.getRooms(req.user.id)).map(publicRoom);

    res.set('Cache-Control', 'no-store');
    res.json(myRooms);
  });

  // Create a room for the user's current game.
  apiRouter.post('/rooms', verifyAuth, async (req, res) => {
    const { gameId } = req.body || {};

    const session = await DB.getGameSession(req.user.id);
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
    const existingRoom = await DB.getRoomForGame(req.user.id, game.id);
    if (existingRoom) {
      return res.json(publicRoom(existingRoom));
    }

    // Retry if two requests generate the same code concurrently.
    for (let attempt = 0; attempt < 10; attempt++) {
      const room = {
        code: generateRoomCode(),
        gameId: game.id,
        hostId: req.user.id,
        host: req.user.name,
        name: `${game.teamOne} vs ${game.teamTwo}`,
        createdAt: new Date().toISOString(),
      };

      try {
        await DB.addRoom(room);
        return res.status(201).json(publicRoom(room));
      } catch (error) {
        if (error.code !== 11000) throw error;
        const existing = await DB.getRoomForGame(req.user.id, game.id);
        if (existing) return res.json(publicRoom(existing));
      }
    }

    return res.status(503).json({ msg: 'Unable to create a room. Try again.' });
  });

  // Join or refresh a spectator room.
  apiRouter.get('/rooms/:code', verifyAuth, async (req, res) => {
    const code = req.params.code
      .trim()
      .toUpperCase();

    if (!/^[A-Z0-9]{6}$/.test(code)) {
      return res.status(400).json({
        msg: 'Invalid room code.',
      });
    }

    const room = await DB.getRoom(code);

    if (!room) {
      return res.status(404).json({
        msg: 'Room not found.',
      });
    }

    const game = await findRoomGame(room);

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