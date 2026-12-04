import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import {
  getRooms,
  createGameRoom,
  getRoom,
} from './roomService';

import './rooms.css';

export function Rooms({ user, session }) {
  const [rooms, setRooms] = useState([]);

  const [enteredCode, setEnteredCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [directoryLoading, setDirectoryLoading] =
    useState(true);

  const [directoryError, setDirectoryError] =
    useState('');

  const [directoryRefresh, setDirectoryRefresh] =
    useState(0);

  const [creating, setCreating] = useState(false);

  const [roomData, setRoomData] = useState(null);
  const [roomError, setRoomError] = useState(null);
  const [refreshCount, setRefreshCount] = useState(0);

  const [searchParams, setSearchParams] =
    useSearchParams();

  const selectedCode =
    (searchParams.get('code') || '').toUpperCase();

  const selectedRoom =
    roomData?.room.code === selectedCode
      ? roomData.room
      : null;

  const selectedGame = selectedRoom
    ? roomData.game
    : null;

  const selectedError =
    roomError?.code === selectedCode
      ? roomError.message
      : '';

  const currentGame = session.currentGame;
  const viewerName = user.name;

  // Retrieve the user's created rooms.
  useEffect(() => {
    const controller = new AbortController();

    setDirectoryLoading(true);
    setDirectoryError('');

    async function loadDirectory() {
      try {
        const data = await getRooms(controller.signal);

        if (!controller.signal.aborted) {
          setRooms(data);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setDirectoryError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setDirectoryLoading(false);
        }
      }
    }

    loadDirectory();

    return () => controller.abort();
  }, [user.id, directoryRefresh]);

  // Retrieve scoreboard updates every two seconds.
  useEffect(() => {
    if (!selectedCode) return;

    const controller = new AbortController();
    let timeoutId;

    setRoomError(null);

    async function refreshRoom() {
      let continuePolling = true;

      try {
        const data = await getRoom(
          selectedCode,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setRoomData(data);
          setRoomError(null);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setRoomData(null);

          setRoomError({
            code: selectedCode,
            message: error.message,
          });

          // Stop polling invalid or inaccessible rooms.
          if ([400, 401, 404].includes(error.status)) {
            continuePolling = false;
          }
        }
      } finally {
        if (
          !controller.signal.aborted &&
          continuePolling
        ) {
          timeoutId = window.setTimeout(
            refreshRoom,
            2000
          );
        }
      }
    }

    refreshRoom();

    return () => {
      controller.abort();
      window.clearTimeout(timeoutId);
    };
  }, [selectedCode, refreshCount]);

  // Create a server-managed room.
  async function createRoom() {
    if (creating) return;

    setError('');
    setNotice('');

    if (!currentGame || currentGame.id === 'demo') {
      setError(
        'Create a custom matchup in Gamecast before creating a room.'
      );
      return;
    }

    setCreating(true);

    try {
      const room = await createGameRoom(
        currentGame.id
      );

      setRooms(previous => [
        room,
        ...previous.filter(
          item => item.code !== room.code
        ),
      ]);

      setEnteredCode(room.code);
      setRoomData(null);
      setRoomError(null);

      setSearchParams({ code: room.code });
      setRefreshCount(count => count + 1);

      setNotice(`Room ${room.code} is ready.`);
    } catch (error) {
      setError(
        error.message || 'Unable to create room.'
      );
    } finally {
      setCreating(false);
    }
  }

  // Join a room using its six-character code.
  function joinRoom(event) {
    event.preventDefault();

    const code = enteredCode.trim().toUpperCase();

    setError('');
    setNotice('');

    if (!/^[A-Z0-9]{6}$/.test(code)) {
      setError(
        'Enter a valid six-character room code.'
      );
      return;
    }

    setRoomData(null);
    setRoomError(null);

    setSearchParams({ code });
    setRefreshCount(count => count + 1);
  }

  // Open a room from the user's directory.
  function openRoom(room) {
    setEnteredCode(room.code);
    setRoomData(null);
    setRoomError(null);

    setSearchParams({ code: room.code });
    setRefreshCount(count => count + 1);

    setError('');
    setNotice('');
  }

  // Leave the current spectator view.
  function leaveRoom() {
    setSearchParams({});

    setRoomData(null);
    setRoomError(null);
    setError('');

    setNotice('You left the room view.');
  }

  // Manually retrieve the latest scoreboard.
  function refreshScoreboard() {
    setRefreshCount(count => count + 1);
  }

  return (
    <main className="rooms-page">
      <h2>Game Rooms</h2>

      <p className="rooms-description">
        Create a room for your current ultimate frisbee
        game and share its code with other users.
        Spectators can join from another device to view
        the scoreboard, player statistics, and
        play-by-play updates.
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
          disabled={
            currentGame.id === 'demo' ||
            creating ||
            directoryLoading
          }
          onClick={createRoom}
        >
          {creating
            ? 'Creating Room...'
            : 'Create Room for Current Game'}
        </button>

        <p className="rooms-muted">
          Need a new matchup?{' '}
          <Link to="/gamecast">
            Go to Gamecast
          </Link>.
        </p>
      </section>

      {/* Join a room */}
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

      {/* Server-backed room directory */}
      <section>
        <h3>My Rooms ({rooms.length})</h3>

        {directoryLoading ? (
          <p>Loading your rooms...</p>
        ) : directoryError ? (
          <>
            <p className="rooms-error" role="alert">
              {directoryError}
            </p>

            <button
              type="button"
              onClick={() =>
                setDirectoryRefresh(count => count + 1)
              }
            >
              Retry
            </button>
          </>
        ) : rooms.length === 0 ? (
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

      {/* Read-only spectator room */}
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

          {selectedError ? (
            <>
              <p className="rooms-error" role="alert">
                {selectedError}
              </p>

              <button
                type="button"
                onClick={refreshScoreboard}
              >
                Try Again
              </button>
            </>
          ) : !selectedRoom || !selectedGame ? (
            <p role="status">
              Loading game room...
            </p>
          ) : (
            <>
              <h4>{selectedRoom.name}</h4>

              <p>
                Hosted by:{' '}
                <strong>{selectedRoom.host}</strong>
              </p>

              <p>
                Location: {selectedGame.location}
              </p>

              <p>
                Status:{' '}
                <strong>{selectedGame.status}</strong>
              </p>

              <p className="rooms-muted">
                Share room code{' '}
                <strong>{selectedRoom.code}</strong>
                {' '}with other DiscTrack users.
              </p>

              {/* Scoreboard */}
              <div
                className="room-scoreboard"
                aria-live="polite"
              >
                <div>
                  <span>
                    {selectedGame.teamOne}
                  </span>

                  <strong>
                    {selectedGame.teamOneScore}
                  </strong>
                </div>

                <div>
                  <span>
                    {selectedGame.teamTwo}
                  </span>

                  <strong>
                    {selectedGame.teamTwoScore}
                  </strong>
                </div>
              </div>

              {/* Possession */}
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
                onClick={refreshScoreboard}
              >
                Refresh Scoreboard
              </button>

              <p className="rooms-muted">
                Scoreboard updates are retrieved from
                the server automatically about every
                two seconds.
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

              {/* Play-by-play updates */}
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