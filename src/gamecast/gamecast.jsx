
import React, { useState } from 'react';
import './gamecast.css';

// Mock game data
const initialGame = {
  whiteScore: 6,
  blackScore: 7,
  possession: 'Team Black',
  status: 'In Progress',
  nextEventId: 4,
  updates: [
    { id: 3, text: 'Team White scored! Score is now 6-7.' },
    { id: 2, text: 'Joe recorded an assist.' },
    { id: 1, text: 'Team Black gained possession.' },
  ],
};

// Add a new event to the play-by-play history
function addUpdate(game, text) {
  return {
    ...game,
    nextEventId: game.nextEventId + 1,
    updates: [
      { id: game.nextEventId, text },
      ...game.updates,
    ],
  };
}

export function Gamecast() {
  const [game, setGame] = useState(initialGame);

  const isFinished = game.status === 'Final';

  // Record a point for either team
  function recordScore(team) {
    setGame((current) => {
      if (current.status === 'Final') return current;

      const whiteScore =
        current.whiteScore + (team === 'Team White' ? 1 : 0);

      const blackScore =
        current.blackScore + (team === 'Team Black' ? 1 : 0);

      const otherTeam =
        team === 'Team White' ? 'Team Black' : 'Team White';

      return addUpdate(
        {
          ...current,
          whiteScore,
          blackScore,
          possession: otherTeam,
        },
        `${team} scored! Score is now ${whiteScore}-${blackScore}.`
      );
    });
  }

  // Switch possession when a turnover occurs
  function recordTurnover() {
    setGame((current) => {
      if (current.status === 'Final') return current;

      const otherTeam =
        current.possession === 'Team White'
          ? 'Team Black'
          : 'Team White';

      return addUpdate(
        {
          ...current,
          possession: otherTeam,
        },
        `${current.possession} turned it over. ${otherTeam} gained possession.`
      );
    });
  }

  // End the current game
  function finishGame() {
    setGame((current) => {
      if (current.status === 'Final') return current;

      return addUpdate(
        { ...current, status: 'Final' },
        'The game has ended.'
      );
    });
  }

  // Reset the demonstration
  function resetGame() {
    setGame(initialGame);
  }

  return (
    <main className="gamecast-page">
      <h2>Gamecast</h2>

      {/* Game information */}
      <section>
        <h3>Team White vs Team Black</h3>
        <p>Location: Provo, UT</p>
        <p>
          Game Status: <strong>{game.status}</strong>
        </p>
        <p>
          Possession:{' '}
          <strong>
            {isFinished
              ? 'None (game finished)'
              : game.possession}
          </strong>
        </p>
      </section>

      <hr />

      {/* Live game updates */}
      <section>
        <h3>Live Game Updates</h3>

        <ul className="game-updates" aria-live="polite">
          {game.updates.map((update) => (
            <li key={update.id}>{update.text}</li>
          ))}
        </ul>
      </section>

      <hr />

      {/* Game field */}
      <section>
        <h3>Game Field</h3>

        <table className="game-field">
          <tbody>
            <tr>
              <th rowSpan="5">End Zone</th>
              <td></td>
              <td></td>
              <td></td>
              <th rowSpan="5">End Zone</th>
            </tr>
            <tr>
              <td>●</td>
              <td></td>
              <td>●</td>
            </tr>
            <tr>
              <td></td>
              <td>○</td>
              <td></td>
            </tr>
            <tr>
              <td>●</td>
              <td></td>
              <td>●</td>
            </tr>
            <tr>
              <td></td>
              <td></td>
              <td></td>
            </tr>
          </tbody>
        </table>
      </section>

      <hr />

      {/* Scoreboard */}
      <section>
        <h3>Score</h3>

        <div className="game-score" aria-live="polite">
          <p>
            Team White: <strong>{game.whiteScore}</strong>
          </p>
          <p>
            Team Black: <strong>{game.blackScore}</strong>
          </p>
        </div>
      </section>

      {/* Game controls */}
      <section>
        <h3>Game Controls</h3>

        <div className="game-controls">
          <button
            type="button"
            onClick={() => recordScore('Team White')}
            disabled={isFinished}
          >
            Team White Scores
          </button>

          <button
            type="button"
            onClick={() => recordScore('Team Black')}
            disabled={isFinished}
          >
            Team Black Scores
          </button>

          <button
            type="button"
            onClick={recordTurnover}
            disabled={isFinished}
          >
            Record Turnover
          </button>

          <button
            type="button"
            onClick={finishGame}
            disabled={isFinished}
          >
            End Game
          </button>

          <button
            type="button"
            className="reset-game"
            onClick={resetGame}
          >
            Reset Demo
          </button>
        </div>

        <p className="game-hint">
          Demo only: changes reset when you leave or reload
          this page. Saving games comes next.
        </p>
      </section>

      <hr />

      {/* Weather placeholder */}
      <section>
        <h3>Game Weather</h3>
        <p>Temperature: --°F</p>
        <p>Conditions: --</p>
        <p>Wind: -- mph</p>
        <p>Precipitation: --%</p>
      </section>
    </main>
  );
}
