const { MongoClient } = require('mongodb');
const config = require('./dbConfig.json');

const url = `mongodb+srv://${encodeURIComponent(config.userName)}:${encodeURIComponent(config.password)}@${config.hostname}/`;

const client = new MongoClient(url, {
  serverSelectionTimeoutMS: 10000,
});

const db = client.db('disctrack');

const users = db.collection('users');
const gameSessions = db.collection('gameSessions');
const rooms = db.collection('rooms');

async function connect() {
  await client.connect();
  await db.command({ ping: 1 });

  // Prevent duplicate accounts and identifiers.
  await users.createIndex(
    { email: 1 },
    { unique: true }
  );

  await users.createIndex(
    { id: 1 },
    { unique: true }
  );

  await users.createIndex(
    { token: 1 },
    { unique: true, sparse: true }
  );

  await gameSessions.createIndex(
    { userId: 1 },
    { unique: true }
  );

  await rooms.createIndex(
    { code: 1 },
    { unique: true }
  );

  await rooms.createIndex(
    { hostId: 1, gameId: 1 },
    { unique: true }
  );

  await rooms.createIndex({
    hostId: 1,
    createdAt: -1,
  });

  console.log('Connected to DiscTrack MongoDB database');
}

// User authentication

function getUser(email) {
  return users.findOne({ email });
}

function getUserByToken(token) {
  if (typeof token !== 'string' || !token) {
    return null;
  }

  return users.findOne({
    token,
    tokenExpires: { $gt: Date.now() },
  });
}

function addUser(user) {
  return users.insertOne(user);
}

function updateSession(id, token, tokenExpires) {
  return users.updateOne(
    { id },
    { $set: { token, tokenExpires } }
  );
}

function removeSession(token) {
  if (typeof token !== 'string' || !token) {
    return;
  }

  return users.updateOne(
    { token },
    { $unset: { token: '', tokenExpires: '' } }
  );
}

// Game sessions

async function getGameSession(userId) {
  const session = await gameSessions.findOne(
    { userId },
    {
      projection: {
        _id: 0,
        currentGame: 1,
        history: 1,
      },
    }
  );

  return session || {
    currentGame: null,
    history: [],
  };
}

function saveGameSession(userId, session) {
  return gameSessions.updateOne(
    { userId },
    {
      $set: {
        currentGame: session.currentGame,
        history: session.history,
      },
    },
    { upsert: true }
  );
}

// Multiplayer rooms

function getRooms(hostId) {
  return rooms
    .find({ hostId })
    .sort({ createdAt: -1 })
    .toArray();
}

function getRoom(code) {
  return rooms.findOne({ code });
}

function getRoomForGame(hostId, gameId) {
  return rooms.findOne({ hostId, gameId });
}

function addRoom(room) {
  return rooms.insertOne(room);
}

module.exports = {
  connect,
  getUser,
  getUserByToken,
  addUser,
  updateSession,
  removeSession,
  getGameSession,
  saveGameSession,
  getRooms,
  getRoom,
  getRoomForGame,
  addRoom,
};