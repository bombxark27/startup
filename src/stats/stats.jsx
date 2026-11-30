
import React, { useState } from 'react';
import { loadGame } from '../gamecast/gameStorage';
import './stats.css';

export function Stats() {
  // Load the saved game when this page is opened.
  const [game] = useState(loadGame);

  // Sort by team, goals, and then player name.
  const players = [...game.players].sort(
    (a, b) =>
      a.team - b.team ||
      b.goals - a.goals ||
      a.name.localeCompare(b.name)
  );

  return (
    <main className="stats-page">
      <h2>Stats</h2>

      <h3>
        {game.teamOne} vs {game.teamTwo}
      </h3>

      <p>
        Current game: {game.teamOneScore}–
        {game.teamTwoScore} ({game.status})
      </p>

      <p className="stats-note">
        Player stats reflect events credited after players
        were added. Previously recorded team-only points
        are not assigned to players.
      </p>

      {players.length === 0 ? (
        <p>
          No players yet. Add players on the Gamecast
          page to track individual stats.
        </p>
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
              {players.map((player) => (
                <tr key={player.id}>
                  <td>{player.name}</td>

                  <td>
                    {player.team === 1
                      ? game.teamOne
                      : game.teamTwo}
                  </td>

                  <td>{player.goals}</td>
                  <td>{player.assists}</td>
                  <td>{player.turnovers}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
