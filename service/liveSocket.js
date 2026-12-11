const { WebSocketServer, WebSocket } = require('ws');
const cookieParser = require('cookie-parser');
const DB = require('./database');
const { publicRoom, publicGame, findRoomGame } = require('./roomRoutes');

// Keep live connections separate from persistent game data.
function createLiveSocket(httpServer) {
  const sockets = new WebSocketServer({
    server: httpServer,
    path: '/ws',
    maxPayload: 4096,
  });

  function send(socket, message) {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  }

  function reject(socket, message, code = 1008) {
    send(socket, { type: 'error', message });
    socket.close(code, 'Subscription unavailable');
  }

  // Serialize snapshots on each connection, so an initial snapshot cannot
  // overwrite a newer update. Always read the committed database state.
  function enqueue(socket, task) {
    socket.queue = socket.queue.then(async () => {
      if (socket.readyState !== WebSocket.OPEN) return;
      await task();
    }).catch(error => {
      console.error('Live socket error:', error.name);
      reject(socket, 'Live updates temporarily unavailable.', 1011);
    });
  }

  async function authenticate(socket) {
    const user = await DB.getUserByToken(socket.token);
    if (!user) reject(socket, 'Sign in to receive live updates.');
    return user;
  }

  async function snapshot(socket, initial = false) {
    if (!(await authenticate(socket))) return;
    const sub = socket.subscription;
    if (!sub) return;

    if (sub.room) {
      const game = await findRoomGame(sub.room);
      if (!game) return reject(socket, 'This room game is unavailable.');
      send(socket, {
        type: 'roomSnapshot',
        room: publicRoom(sub.room),
        game: publicGame(game),
        initial,
      });
    } else {
      const session = await DB.getGameSession(sub.hostId);
      const game = session.currentGame;
      send(socket, {
        type: 'gameSnapshot',
        game: game && game.id !== 'demo' ? publicGame(game) : null,
        initial,
      });
    }
  }

  sockets.on('connection', (socket, req) => {
    socket.on('error', () => socket.terminate());

    // Browsers send Origin and the existing HTTP-only authentication cookie.
    try {
      if (req.headers.origin &&
          new URL(req.headers.origin).host !== req.headers.host) {
        return reject(socket, 'Invalid connection origin.');
      }
    } catch {
      return reject(socket, 'Invalid connection origin.');
    }

    cookieParser()(req, {}, () => {});
    socket.token = req.cookies.token;
    socket.queue = Promise.resolve();
    socket.isAlive = true;
    socket.on('pong', () => { socket.isAlive = true; });

    enqueue(socket, () => authenticate(socket));

    socket.on('message', (data, isBinary) => {
      enqueue(socket, async () => {
        const user = await authenticate(socket);
        if (!user) return;

        let message;
        try {
          if (isBinary) throw new Error('Binary message');
          message = JSON.parse(data.toString());
        } catch {
          return reject(socket, 'Invalid live message.');
        }

        if (message?.type === 'watchGame') {
          socket.subscription = { hostId: user.id };
        } else if (message?.type === 'joinRoom' &&
                   typeof message.code === 'string' &&
                   /^[A-Z0-9]{6}$/.test(message.code)) {
          const room = await DB.getRoom(message.code);
          if (!room) return reject(socket, 'Room not found.');
          socket.subscription = { hostId: room.hostId, room };
        } else {
          return reject(socket, 'Invalid subscription request.');
        }

        await snapshot(socket, true);
      });
    });
  });

  // Clean up dead peers and invalidate expired or logged-out sessions.
  const heartbeat = setInterval(() => {
    for (const socket of sockets.clients) {
      if (socket.readyState !== WebSocket.OPEN) continue;

      if (!socket.isAlive) {
        socket.terminate();
        continue;
      }

      socket.isAlive = false;
      socket.ping();
      enqueue(socket, () => authenticate(socket));
    }
  }, 30000);

  sockets.on('close', () => clearInterval(heartbeat));

  return {
    close() {
      for (const socket of sockets.clients) socket.terminate();
      sockets.close();
    },

    // Called only after a host's validated HTTP save succeeds.
    publish(hostId) {
      for (const socket of sockets.clients) {
        if (socket.subscription?.hostId === hostId) {
          enqueue(socket, () => snapshot(socket));
        }
      }
    },
  };
}

module.exports = { createLiveSocket };