const express = require('express');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const { randomUUID } = require('node:crypto');
const DB = require('./database');
const { registerGameRoutes } = require('./gameRoutes');
const { registerRoomRoutes } = require('./roomRoutes');

const app = express();
const port = process.argv.length > 2 ? process.argv[2] : 4000;

const authCookieName = 'token';
const sessionDuration = 1000 * 60 * 60 * 24 * 7;

app.set('trust proxy', 'loopback');
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(express.static('public'));

// API router
const apiRouter = express.Router();
app.use('/api', apiRouter);

// Health check
apiRouter.get('/health', (req, res) => {
  res.json({ message: 'DiscTrack service is running' });
});

// Register a new user
apiRouter.post('/auth/create', async (req, res) => {
  const { name, email, password } = req.body || {};

  if (
    typeof name !== 'string' ||
    name.trim().length < 2 ||
    name.trim().length > 30
  ) {
    return res.status(400).send({
      msg: 'Display name must be between 2 and 30 characters',
    });
  }

  if (
    typeof email !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return res.status(400).send({
      msg: 'Enter a valid email address',
    });
  }

  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    return res.status(400).send({
      msg: 'Password must be at least 8 characters and at most 72 bytes',
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (await DB.getUser(normalizedEmail)) {
    return res.status(409).send({
      msg: 'An account with this email already exists',
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = {
    id: randomUUID(),
    name: name.trim(),
    email: normalizedEmail,
    password: passwordHash,
    token: randomUUID(),
    tokenExpires: Date.now() + sessionDuration,
  };

  try {
    await DB.addUser(user);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).send({
        msg: 'An account with this email already exists',
      });
    }
    throw error;
  }

  setAuthCookie(req, res, user.token);

  res.status(201).send(publicUser(user));
});

// Log in to an existing account
apiRouter.post('/auth/login', async (req, res) => {
  const { email, password } = req.body || {};

  if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    return res.status(400).send({
      msg: 'Email and password are required',
    });
  }

  const user = await DB.getUser(email.trim().toLowerCase());

  if (user && (await bcrypt.compare(password, user.password))) {
    await createSession(req, res, user);

    return res.send(publicUser(user));
  }

  res.status(401).send({
    msg: 'Invalid email or password',
  });
});

// Log out
apiRouter.delete('/auth/logout', async (req, res) => {
  await DB.removeSession(req.cookies[authCookieName]);

  res.clearCookie(authCookieName, {
    secure: req.secure,
    httpOnly: true,
    sameSite: 'strict',
  });

  res.send({
    msg: 'Successfully logged out',
  });
});

// Get the currently authenticated user
apiRouter.get('/auth/me', verifyAuth, (req, res) => {
  res.send(publicUser(req.user));
});

// Authentication middleware
async function verifyAuth(req, res, next) {
  const token = req.cookies[authCookieName];
  const user = await DB.getUserByToken(token);

  if (!user || user.tokenExpires <= Date.now()) {
    return res.status(401).send({
      msg: 'Unauthorized',
    });
  }

  req.user = user;

  next();
}

// Create a new authentication session
async function createSession(req, res, user) {
  const token = randomUUID();
  const tokenExpires = Date.now() + sessionDuration;
  await DB.updateSession(user.id, token, tokenExpires);
  setAuthCookie(req, res, token);
}

// Return only information safe for the frontend
function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

// Store the authentication token in a cookie
function setAuthCookie(req, res, token) {
  res.cookie(authCookieName, token, {
    maxAge: sessionDuration,
    secure: req.secure,
    httpOnly: true,
    sameSite: 'strict',
  });
}

// Game service endpoints
registerGameRoutes(apiRouter, verifyAuth);

// Room service endpoints
registerRoomRoutes(apiRouter, verifyAuth);

// Unknown API endpoint
apiRouter.use((req, res) => {
  res.status(404).send({
    msg: 'Endpoint not found',
  });
});

// Serve React routes in production
app.use((req, res) => {
  res.sendFile('index.html', { root: 'public' });
});

// Default error handler
app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).send({
    msg: 'Internal server error',
  });
});

async function start() {
  await DB.connect();
  app.listen(port, () => {
    console.log(`DiscTrack service listening on port ${port}`);
  });
}

start().catch(error => {
  console.error('Unable to start DiscTrack database:', error.name);
  process.exit(1);
});
