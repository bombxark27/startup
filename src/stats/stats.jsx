
import React, { useState } from 'react';
import { loadSession } from '../gamecast/gameStorage';
import './stats.css';

function savedDate(date) {
  if (!date) return 'Date unavailable';
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime())
    ? 'Date unavailable' : parsed.toLocaleDateString();
}

export function Stats() {
  // Reload storage whenever the Stats route is opened.
  const [session] = useState(loadSession);
  const [selectedId, setSelectedId] = useState(null);

  const selectedGame = selectedId === null
    ? session.currentGame
    : session.history.find(game => game.id === selectedId)
      || session.currentGame;

  const players = [...selectedGame.players].sort((a, b) =>
    a.team - b.team || b.goals - a.goals || a.name.localeCompare(b.name)
  );

  return (
    <main className="stats-page">
      <h2>Stats &amp; Game History</h2>

      <section>
        <h3>Saved Matchups ({session.history.length})</h3>
        {session.history.length === 0 ? (
          <p>No saved games yet. Finish a game or start a new matchup in Gamecast.</p>
        ) : (
          <div className="stats-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Saved</th>
                  <th>Matchup</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {session.history.map(game => (
                  <tr key={game.id}>
                    <td>{savedDate(game.archivedAt)}</td>
                    <td>{game.teamOne} vs {game.teamTwo}</td>
                    <td>{game.teamOneScore}–{game.teamTwoScore}</td>
                    <td>{game.status}</td>
                    <td>
                      <button type="button"
                        onClick={() => setSelectedId(game.id)}>
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <hr />

      <section>
        <h3>{selectedId === null ? 'Current Game' : 'Saved Game Details'}</h3>
        {selectedId !== null && (
          <button type="button" onClick={() => setSelectedId(null)}>
            Show Current Game
          </button>
        )}
        <h4>{selectedGame.teamOne} vs {selectedGame.teamTwo}</h4>
        <p>
          {selectedGame.teamOneScore}–{selectedGame.teamTwoScore}
          {' '}({selectedGame.status}) — {selectedGame.location}
        </p>
        <p className="stats-note">
          Player stats reflect recorded events. Older team-only points
          are not assigned to individual players.
        </p>

        {players.length === 0 ? (
          <p>No individual player statistics recorded for this game.</p>
        ) : (
          <div className="stats-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Team</th>
                  <th>Goals</th>
                  <th>Assists</th>
                  <th>Turnovers</th>
                </tr>
              </thead>
              <tbody>
                {players.map(player => (
                  <tr key={player.id}>
                    <td>{player.name}</td>
                    <td>{player.team === 1 ? selectedGame.teamOne : selectedGame.teamTwo}</td>
                    <td>{player.goals}</td>
                    <td>{player.assists}</td>
                    <td>{player.turnovers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedId !== null && (
        <section>
          <h4>Saved Play-by-Play</h4>
          <ul>
            {selectedGame.updates.map(event => (
              <li key={event.id}>{event.text}</li>
            ))}
          </ul>
          <p className="stats-note">
            Saved games are read-only snapshots; they cannot be resumed in this phase.
          </p>
        </section>
      )}
    </main>
  );
}
