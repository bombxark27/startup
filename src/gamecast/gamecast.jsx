
import React, { useEffect, useState } from 'react';
import './gamecast.css';

// Version 2 adds custom team names and game locations.
const STORAGE_KEY = 'disctrack.gamecast.v2';
const OLD_STORAGE_KEY = 'disctrack.gamecast.v1';

// Default demonstration game
const initialGame = {
  teamOne: 'Team White',
  teamTwo: 'Team Black',
  location: 'Provo, UT',
  teamOneScore: 6,
  teamTwoScore: 7,
  possession: 'Team Black',
  status: 'In Progress',
  nextEventId: 4,
  updates: [
    { id: 3, text: 'Team White scored! Score is now 6-7.' },
    { id: 2, text: 'Joe recorded an assist.' },
    { id: 1, text: 'Team Black gained possession.' },
  ],
};

// Check saved game data before using it
function isValidGame(game) {
  return (
    game !== null &&
    typeof game === 'object' &&
    typeof game.teamOne === 'string' &&
    game.teamOne.trim().length > 0 &&
    typeof game.teamTwo === 'string' &&
    game.teamTwo.trim().length > 0 &&
    game.teamOne.trim().toLowerCase() !==
      game.teamTwo.trim().toLowerCase() &&
    typeof game.location === 'string' &&
    Number.isInteger(game.teamOneScore) &&
    game.teamOneScore >= 0 &&
    Number.isInteger(game.teamTwoScore) &&
    game.teamTwoScore >= 0 &&
    [game.teamOne, game.teamTwo].includes(game.possession) &&
    ['In Progress', 'Final'].includes(game.status) &&
    Number.isInteger(game.nextEventId) &&
    game.nextEventId >= 1 &&
    Array.isArray(game.updates) &&
    game.updates.every(
      (update) =>
        update !== null &&
        typeof update === 'object' &&
        Number.isInteger(update.id) &&
        typeof update.text === 'string'
    )
  );
}

// Load game data from localStorage
function loadGame() {
  try {
    const savedGame = localStorage.getItem(STORAGE_KEY);

    if (savedGame !== null) {
      const parsed = JSON.parse(savedGame);

      if (isValidGame(parsed)) {
        return parsed;
      }
    }

    // Load and convert games saved during Phase 2
    const oldGame = localStorage.getItem(OLD_STORAGE_KEY);

    if (oldGame !== null) {
      const previous = JSON.parse(oldGame);

      const migrated = {
        ...initialGame,
        teamOneScore: previous.whiteScore,
        teamTwoScore: previous.blackScore,
        possession: previous.possession,
        status: previous.status,
        nextEventId: previous.nextEventId,
        updates: previous.updates,
      };

      if (isValidGame(migrated)) {
        return migrated;
      }
    }
  } catch (error) {
    console.warn('Unable to load saved game:', error);
  }

  return initialGame;
}

// Add an event to the play-by-play history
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
  const [game, setGame] = useState(loadGame);

  // State for the new game form
  const [showSetup, setShowSetup] = useState(false);
  const [teamOneInput, setTeamOneInput] = useState('');
  const [teamTwoInput, setTeamTwoInput] = useState('');
  const [locationInput, setLocationInput] = useState('Provo, UT');
  const [formError, setFormError] = useState('');

  const isFinished = game.status === 'Final';

  // Automatically save game changes
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(game)
      );
    } catch (error) {
      console.warn('Unable to save game:', error);
    }
  }, [game]);

  // Create a new game using the form inputs
  function startNewGame(event) {
    event.preventDefault();

    const teamOne = teamOneInput.trim();
    const teamTwo = teamTwoInput.trim();
    const location = locationInput.trim();

    // Validate team names
    if (!teamOne || !teamTwo) {
      setFormError('Please enter a name for both teams.');
      return;
    }

    if (teamOne.toLowerCase() === teamTwo.toLowerCase()) {
      setFormError('Choose different names for the two teams.');
      return;
    }

    const newGame = {
      teamOne,
      teamTwo,
      location: location || 'Location not specified',
      teamOneScore: 0,
      teamTwoScore: 0,
      possession: teamOne,
      status: 'In Progress',
      nextEventId: 2,
      updates: [
        {
          id: 1,
          text: `New game started: ${teamOne} vs ${teamTwo}.`,
        },
      ],
    };

    setGame(newGame);

    // Close and clear the setup form
    setShowSetup(false);
    setFormError('');
    setTeamOneInput('');
    setTeamTwoInput('');
  }

  // Record a point for either team
  function recordScore(teamNumber) {
    setGame((current) => {
      if (current.status === 'Final') return current;

      const scoringTeam =
        teamNumber === 1 ? current.teamOne : current.teamTwo;

      const otherTeam =
        teamNumber === 1 ? current.teamTwo : current.teamOne;

      const teamOneScore =
        current.teamOneScore + (teamNumber === 1 ? 1 : 0);

      const teamTwoScore =
        current.teamTwoScore + (teamNumber === 2 ? 1 : 0);

      return addUpdate(
        {
          ...current,
          teamOneScore,
          teamTwoScore,
          possession: otherTeam,
        },
        `${scoringTeam} scored! Score is now ${teamOneScore}-${teamTwoScore}.`
      );
    });
  }

  // Switch possession when a turnover occurs
  function recordTurnover() {
    setGame((current) => {
      if (current.status === 'Final') return current;

      const otherTeam =
        current.possession === current.teamOne
          ? current.teamTwo
          : current.teamOne;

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
        {
          ...current,
          status: 'Final',
        },
        'The game has ended.'
      );
    });
  }

  // Restore the original demonstration
  function resetGame() {
    setGame(initialGame);
    setFormError('');
  }

  return (
    <main className="gamecast-page">
      <h2>Gamecast</h2>

      {/* Game setup */}
      <section>
        <h3>Game Setup</h3>

        <button
          type="button"
          onClick={() => {
            setShowSetup((current) => !current);
            setFormError('');
          }}
        >
          {showSetup ? 'Cancel Setup' : 'Create New Game'}
        </button>

        {showSetup && (
          <form
            className="game-setup-form"
            onSubmit={startNewGame}
          >
            <p className="game-hint">
              Starting a new game replaces the current saved
              game. Previous games are not archived yet.
            </p>

            <div className="setup-field">
              <label htmlFor="team-one-name">
                First team
              </label>

              <input
                id="team-one-name"
                type="text"
                value={teamOneInput}
                onChange={(event) =>
                  setTeamOneInput(event.target.value)
                }
                placeholder="e.g. BYU"
                maxLength={30}
                required
              />
            </div>

            <div className="setup-field">
              <label htmlFor="team-two-name">
                Second team
              </label>

              <input
                id="team-two-name"
                type="text"
                value={teamTwoInput}
                onChange={(event) =>
                  setTeamTwoInput(event.target.value)
                }
                placeholder="e.g. Utah"
                maxLength={30}
                required
              />
            </div>

            <div className="setup-field">
              <label htmlFor="game-location">
                Location (optional)
              </label>

              <input
                id="game-location"
                type="text"
                value={locationInput}
                onChange={(event) =>
                  setLocationInput(event.target.value)
                }
                placeholder="e.g. Provo, UT"
                maxLength={80}
              />
            </div>

            {formError && (
              <p
                className="game-setup-error"
                role="alert"
              >
                {formError}
              </p>
            )}

            <div className="setup-actions">
              <button type="submit">
                Start Game
              </button>

              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setShowSetup(false);
                  setFormError('');
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Game information */}
      <section>
        <h3>
          {game.teamOne} vs {game.teamTwo}
        </h3>

        <p>Location: {game.location}</p>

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
            <li key={update.id}>
              {update.text}
            </li>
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
            {game.teamOne}: <strong>{game.teamOneScore}</strong>
          </p>

          <p>
            {game.teamTwo}: <strong>{game.teamTwoScore}</strong>
          </p>
        </div>
      </section>

      {/* Game controls */}
      <section>
        <h3>Game Controls</h3>

        <div className="game-controls">
          <button
            type="button"
            onClick={() => recordScore(1)}
            disabled={isFinished}
          >
            {game.teamOne} Scores
          </button>

          <button
            type="button"
            onClick={() => recordScore(2)}
            disabled={isFinished}
          >
            {game.teamTwo} Scores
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
          Game data is saved in this browser.
          Reset Demo restores the original
          Team White vs Team Black example.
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
