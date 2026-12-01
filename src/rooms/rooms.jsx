import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { loadSession } from '../gamecast/gameStorage';
import './rooms.css';

const ROOMS_KEY = 'disctrack.rooms.v1';

// Read locally created game rooms.
function loadRooms() {
  try {
    const saved = localStorage.getItem(ROOMS_KEY);
    if (!saved) return [];

    const rooms = JSON.parse(saved);

    if (!Array.isArray(rooms)) return [];

    return rooms.filter(room =>
      room &&
      typeof room.code === 'string' &&
      /^[A-Z0-9]{6}$/.test(room.code) &&
      typeof room.gameId === 'string' &&
      typeof room.name === 'string' &&
      typeof room.host === 'string' &&
      typeof room.createdAt === 'string'
    );
  } catch (error) {
    console.warn('Unable to load rooms:', error);
    return [];
  }
}

// Save the room directory in browser storage.
function saveRooms(rooms) {
  try {
    localStorage.setItem(ROOMS_KEY, JSON.stringify(rooms));
    return true;
  } catch (error) {
    console.warn('Unable to save rooms:', error);
    return false;
  }
}

// Generate a room code not already used locally.
function generateRoomCode(rooms) {
  let code;

  do {
    const random =
      typeof crypto !== 'undefined' &&
      typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replaceAll('-', '').slice(0, 6)
        : Math.random().toString(36).slice(2, 8);

    code = random.toUpperCase().padEnd(6, '0');
  } while (rooms.some(room => room.code === code));

  return code;
}

// Find the game represented by a room.
function findRoomGame(session, room) {
  if (!room) return null;

  if (session.currentGame.id === room.gameId) {
    return session.currentGame;
  }

  return session.history.find(
    game => game.id === room.gameId
  ) || null;
}

export function Rooms({ user }) {
  const [rooms, setRooms] = useState(loadRooms);
  const [session, setSession] = useState(loadSession);

  const [enteredCode, setEnteredCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [searchParams, setSearchParams] = useSearchParams();

  const selectedCode =
    (searchParams.get('code') || '').toUpperCase();

  const selectedRoom = rooms.find(
    room => room.code === selectedCode
  );

  const selectedGame = findRoomGame(
    session,
    selectedRoom
  );

  const currentGame = session.currentGame;

  const viewerName = user?.name || 'Guest';

  // Refresh local room and game data.
  function refreshData() {
    setRooms(loadRooms());
    setSession(loadSession());
  }

  // Simulate receiving game data changes.
  useEffect(() => {
    const refresh = () => {
      setRooms(loadRooms());
      setSession(loadSession());
    };

    // Detect changes from another tab.
    window.addEventListener('storage', refresh);

    // Refresh when returning to this tab.
    window.addEventListener('focus', refresh);

    // Poll while viewing a room.
    const intervalId = selectedCode
      ? window.setInterval(refresh, 2000)
      : null;

    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);

      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
    };
  }, [selectedCode]);

  // Create a room for the active game.
  function createRoom() {
    const latestSession = loadSession();
    const game = latestSession.currentGame;

    if (!game || game.id === 'demo') {
      setError(
        'Create a custom matchup in Gamecast before creating a room.'
      );
      return;
    }

    const existingRooms = loadRooms();

    // Reuse a room if this game already has one.
    const previousRoom = existingRooms.find(
      room => room.gameId === game.id
    );

    const room = previousRoom || {
      code: generateRoomCode(existingRooms),
      gameId: game.id,
      name: `${game.teamOne} vs ${game.teamTwo}`,
      host: viewerName,
      createdAt: new Date().toISOString(),
    };

    if (!previousRoom) {
      const saved = saveRooms([
        room,
        ...existingRooms,
      ]);

      if (!saved) {
        setError(
          'Unable to save this room in the browser.'
        );
        return;
      }
    }

    setRooms(
      previousRoom
        ? existingRooms
        : [room, ...existingRooms]
    );

    setSession(latestSession);
    setEnteredCode(room.code);
    setSearchParams({ code: room.code });

    setError('');
    setNotice(
      previousRoom
        ? `Opened existing room ${room.code}.`
        : `Created room ${room.code}.`
    );
  }

  // Join an existing browser-local room.
  function joinRoom(event) {
    event.preventDefault();

    const code = enteredCode.trim().toUpperCase();

    if (!/^[A-Z0-9]{6}$/.test(code)) {
      setError(
        'Enter a valid six-character room code.'
      );
      return;
    }

    const savedRooms = loadRooms();

    const room = savedRooms.find(
      item => item.code === code
    );

    if (!room) {
      setError(
        'Room not found. Demo room codes only work in the browser where they were created.'
      );
      return;
    }

    setRooms(savedRooms);
    setSession(loadSession());
    setSearchParams({ code });

    setError('');
    setNotice(
      `Joined the demo room as ${viewerName}.`
    );
  }

  // Open a room from the locally saved room list.
  function openRoom(room) {
    refreshData();
    setEnteredCode(room.code);
    setSearchParams({ code: room.code });

    setError('');
    setNotice(`Viewing room ${room.code}.`);
  }

  // Return to the room directory.
  function leaveRoom() {
    setSearchParams({});
    setNotice('You left the room view.');
    setError('');
  }

  return (
    <main className="rooms-page">
      <h2>Game Rooms</h2>

      <p className="rooms-description">
        Create a room for your current game or join
        an existing demo room to watch its scoreboard.
        Rooms are stored locally until the backend
        multiplayer service is implemented.
      </p>

      {/* Create a room */}
      <section>
        <h3>Create a Game Room</h3>

        <p>
          Current matchup:{' '}
          <strong>
            {currentGame.teamOne} vs{' '}
            {currentGame.teamTwo}
          </strong>
        </p>

        <p>
          Score: {currentGame.teamOneScore}–
          {currentGame.teamTwoScore}
        </p>

        {currentGame.id === 'demo' && (
          <p className="rooms-muted">
            You must create a custom game before
            you can create a room.
          </p>
        )}

        <button
          type="button"
          disabled={currentGame.id === 'demo'}
          onClick={createRoom}
        >
          Create Room for Current Game
        </button>

        <p className="rooms-muted">
          Need a new matchup?{' '}
          <Link to="/gamecast">
            Go to Gamecast
          </Link>.
        </p>
      </section>

      {/* Join a room using its code */}
      <section>
        <h3>Join a Game Room</h3>

        <form
          className="room-join-form"
          onSubmit={joinRoom}
        >
          <label htmlFor="room-code">
            Room code
          </label>

          <input
            id="room-code"
            type="text"
            value={enteredCode}
            maxLength={6}
            placeholder="e.g. ABC123"
            onChange={event => {
              setEnteredCode(
                event.target.value.toUpperCase()
              );
              setError('');
            }}
            required
          />

          <button type="submit">
            Join Room
          </button>
        </form>

        <p className="rooms-muted">
          Viewing as: <strong>{viewerName}</strong>
        </p>

        {error && (
          <p className="rooms-error" role="alert">
            {error}
          </p>
        )}

        {notice && (
          <p className="rooms-notice" role="status">
            {notice}
          </p>
        )}
      </section>

      {/* Room directory */}
      <section>
        <h3>
          My Demo Rooms ({rooms.length})
        </h3>

        {rooms.length === 0 ? (
          <p>
            No rooms created yet. Start a custom
            matchup and create its first room.
          </p>
        ) : (
          <div className="room-directory">
            {rooms.map(room => (
              <div
                className="room-directory-card"
                key={room.code}
              >
                <h4>{room.name}</h4>

                <p>
                  Room code:{' '}
                  <strong>{room.code}</strong>
                </p>

                <p className="rooms-muted">
                  Created by {room.host}
                </p>

                <button
                  type="button"
                  onClick={() => openRoom(room)}
                >
                  View Room
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Read-only game room */}
      {selectedCode && (
        <section className="room-view">
          <div className="room-view-heading">
            <div>
              <h3>Room: {selectedCode}</h3>
              <p className="rooms-muted">
                Spectator view — read only
              </p>
            </div>

            <button
              type="button"
              onClick={leaveRoom}
            >
              Leave Room
            </button>
          </div>

          {!selectedRoom ? (
            <p className="rooms-error">
              This room does not exist in this browser.
            </p>
          ) : !selectedGame ? (
            <p className="rooms-error">
              The game data for this room is unavailable.
            </p>
          ) : (
            <>
              <h4>{selectedRoom.name}</h4>

              <p>
                Location: {selectedGame.location}
              </p>

              <p>
                Status:{' '}
                <strong>{selectedGame.status}</strong>
              </p>

              {/* Read-only scoreboard */}
              <div
                className="room-scoreboard"
                aria-live="polite"
              >
                <div>
                  <span>{selectedGame.teamOne}</span>
                  <strong>
                    {selectedGame.teamOneScore}
                  </strong>
                </div>

                <div>
                  <span>{selectedGame.teamTwo}</span>
                  <strong>
                    {selectedGame.teamTwoScore}
                  </strong>
                </div>
              </div>

              <p>
                Possession:{' '}
                <strong>
                  {selectedGame.status === 'Final'
                    ? 'Game finished'
                    : selectedGame.possession}
                </strong>
              </p>

              <button
                type="button"
                onClick={refreshData}
              >
                Refresh Scoreboard
              </button>

              <p className="rooms-muted">
                This view checks saved browser data
                every two seconds. It does not connect
                to a real multiplayer server.
              </p>

              {/* Player statistics */}
              <h4>Player Statistics</h4>

              {selectedGame.players.length === 0 ? (
                <p>No players added to this game.</p>
              ) : (
                <div className="room-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Player</th>
                        <th>Team</th>
                        <th>Goals</th>
                        <th>Assists</th>
                        <th>TOs</th>
                      </tr>
                    </thead>

                    <tbody>
                      {selectedGame.players.map(
                        player => (
                          <tr key={player.id}>
                            <td>{player.name}</td>

                            <td>
                              {player.team === 1
                                ? selectedGame.teamOne
                                : selectedGame.teamTwo}
                            </td>

                            <td>{player.goals}</td>
                            <td>{player.assists}</td>
                            <td>{player.turnovers}</td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Read-only event history */}
              <h4>Play-by-Play</h4>

              <ul className="room-events">
                {selectedGame.updates.map(
                  update => (
                    <li key={update.id}>
                      {update.text}
                    </li>
                  )
                )}
              </ul>
            </>
          )}
        </section>
      )}
    </main>
  );
}