// Send an HTTP request to the authentication service.
async function authRequest(path, options = {}) {
  const response = await fetch(`/api/auth/${path}`, {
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
    throw new Error('Invalid response from the server');
  }

  return data;
}

// Register a new account.
export function registerUser(name, email, password) {
  return authRequest('create', {
    method: 'POST',
    body: JSON.stringify({
      name,
      email,
      password,
    }),
  });
}

// Log in to an existing account.
export function loginUser(email, password) {
  return authRequest('login', {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
    }),
  });
}

// Log out and invalidate the authentication token.
export function logoutUser() {
  return authRequest('logout', {
    method: 'DELETE',
  });
}

// Check whether the browser has a valid session.
export async function getCurrentUser(signal) {
  try {
    return await authRequest('me', {
      method: 'GET',
      signal,
    });
  } catch (error) {
    if (error.status === 401) {
      return null;
    }

    throw error;
  }
}