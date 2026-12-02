const express = require('express');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const { randomUUID } = require('node:crypto');

const app = express();
const port = process.argv.length > 2 ? process.argv[2] : 4000;

const authCookieName = 'token';

// Temporary server-side storage
let users = [];

app.set('trust proxy', 'loopback');
app.use(express.json());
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

  // Validate the display name
  if (
    typeof name !== 'string' ||
    name.trim().length < 2 ||
    name.trim().length > 30
  ) {
    return res.status(400).send({
      msg: 'Display name must be between 2 and 30 characters',
    });
  }

  // Validate the email
  if (
    typeof email !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return res.status(400).send({
      msg: 'Enter a valid email address',
    });
  }

  // Validate the password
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

  // Prevent duplicate accounts
  if (findUser('email', normalizedEmail)) {
    return res.status(409).send({
      msg: 'An account with this email already exists',
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  // Check again in case another registration occurred
  // while the password was being hashed.
  if (findUser('email', normalizedEmail)) {
    return res.status(409).send({
      msg: 'An account with this email already exists',
    });
  }

  const user = {
    id: randomUUID(),
    name: name.trim(),
    email: normalizedEmail,
    password: passwordHash,
    token: randomUUID(),
  };

  users.push(user);

  setAuthCookie(req, res, user.token);

  res.status(201).send(publicUser(user));
});

// Find a user by a specific field
function findUser(field, value) {
  if (!value) return null;

  return users.find((user) => user[field] === value);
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
    maxAge: 1000 * 60 * 60 * 24 * 7,
    secure: req.secure,
    httpOnly: true,
    sameSite: 'strict',
  });
}

// Unknown API endpoint
apiRouter.use((req, res) => {
  res.status(404).send({ msg: 'Endpoint not found' });
});

// Default error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send({
    msg: 'Internal server error',
  });
});

// Serve React routes in production
app.use((req, res) => {
  res.sendFile('index.html', { root: 'public' });
});

app.listen(port, () => {
  console.log(`DiscTrack service listening on port ${port}`);
});