import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { GameWeather } from './gameWeather';
import { LiveActivity } from './liveActivity';
import {
  initialGame, loadSession, saveSession,
  createGame, addUpdate, addToHistory,
} from './gameStorage';
import './gamecast.css';

function ScoreControl({
  teamName,
  teamNumber,
  players,
  disabled,
  onScore,
}) {
  const [scorerId, setScorerId] = useState('');
  const [assistId, setAssistId] = useState('');

  useEffect(() => {
    setScorerId('');
    setAssistId('');
  }, [players]);

  function score() {
    onScore(teamNumber, scorerId, assistId);
    setScorerId('');
    setAssistId('');
  }

  return (
    <div className="score-control">
      <h4>{teamName}</h4>

      <label>
        Goal scorer (optional)
        <select
          value={scorerId}
          disabled={disabled}
          onChange={event => {
            setScorerId(event.target.value);
            setAssistId('');
          }}
        >
          <option value="">Unassigned</option>
          {players.map(player => (
            <option key={player.id} value={player.id}>
              {player.name}
            </option>
          ))}
        </select>
      </label>

      <label>
        Assist (optional)
        <select
          value={assistId}
          disabled={disabled || !scorerId}
          onChange={event =>
            setAssistId(event.target.value)
          }
        >
          <option value="">No recorded assist</option>
          {players
            .filter(player => String(player.id) !== scorerId)
            .map(player => (
              <option key={player.id} value={player.id}>
                {player.name}
              </option>
            ))}
        </select>
      </label>

      <button
        type="button"
        disabled={disabled}
        onClick={score}
      >
        {teamName} Scores
      </button>
    </div>
  );
}

export function Gamecast() {
  // Keep the current game and saved match history together.
  const [session, setSession] = useState(loadSession);

  const game = session.currentGame;
  const isFinished = game.status === 'Final';

  // Game setup
  const [showSetup, setShowSetup] = useState(false);
  const [teamOneInput, setTeamOneInput] = useState('');
  const [teamTwoInput, setTeamTwoInput] = useState('');
  const [locationInput, setLocationInput] = useState('Provo, UT');
  const [formError, setFormError] = useState('');

  // Player roster
  const [playerName, setPlayerName] = useState('');
  const [playerTeam, setPlayerTeam] = useState('1');
  const [playerError, setPlayerError] = useState('');

  // Turnover tracking
  const [turnoverPlayerId, setTurnoverPlayerId] = useState('');

  const teamOnePlayers = useMemo(
    () => game.players.filter(player => player.team === 1),
    [game.players]
  );

  const teamTwoPlayers = useMemo(
    () => game.players.filter(player => player.team === 2),
    [game.players]
  );

  const possessionTeam =
    game.possession === game.teamOne ? 1 : 2;

  const possessionPlayers = game.players.filter(
    player => player.team === possessionTeam
  );

  // Persist game changes.
  useEffect(() => {
    saveSession(session);
  }, [session]);

  useEffect(() => {
    setTurnoverPlayerId('');
  }, [game.possession]);

  // Update only the active game.
  function updateGame(updater) {
    setSession(current => {
      const nextGame = updater(current.currentGame);

      return nextGame === current.currentGame
        ? current
        : { ...current, currentGame: nextGame };
    });
  }

  function startNewGame(event) {
    event.preventDefault();

    const teamOne = teamOneInput.trim();
    const teamTwo = teamTwoInput.trim();

    if (!teamOne || !teamTwo) {
      setFormError('Enter both team names.');
      return;
    }

    if (teamOne.toLowerCase() === teamTwo.toLowerCase()) {
      setFormError('Team names must be different.');
      return;
    }

    const nextGame = createGame(
      teamOne,
      teamTwo,
      locationInput.trim() || 'Location not specified'
    );

    setSession(current => ({
      currentGame: nextGame,
      history: addToHistory(
        current.history,
        current.currentGame
      ),
    }));

    setShowSetup(false);
    setTeamOneInput('');
    setTeamTwoInput('');
    setFormError('');
    setPlayerName('');
    setPlayerError('');
    setTurnoverPlayerId('');
  }

  function addPlayer(event) {
    event.preventDefault();

    const name = playerName.trim();
    const team = Number(playerTeam);

    if (!name) {
      setPlayerError('Enter a player name.');
      return;
    }

    if (game.players.some(player =>
      player.team === team &&
      player.name.toLowerCase() === name.toLowerCase()
    )) {
      setPlayerError('That player is already on this team.');
      return;
    }

    if (isFinished) return;

    updateGame(current => ({
      ...current,
      nextPlayerId: current.nextPlayerId + 1,
      players: [
        ...current.players,
        {
          id: current.nextPlayerId,
          name,
          team,
          goals: 0,
          assists: 0,
          turnovers: 0,
        },
      ],
    }));

    setPlayerName('');
    setPlayerError('');
  }

  function recordScore(teamNumber, scorerId, assistId) {
    updateGame(current => {
      if (current.status === 'Final') return current;

      const scorer = current.players.find(player =>
        player.id === Number(scorerId) &&
        player.team === teamNumber
      );

      const assister = scorer && current.players.find(
        player =>
          player.id === Number(assistId) &&
          player.team === teamNumber &&
          player.id !== scorer.id
      );

      const team =
        teamNumber === 1
          ? current.teamOne
          : current.teamTwo;

      const next = {
        ...current,

        teamOneScore:
          current.teamOneScore +
          (teamNumber === 1 ? 1 : 0),

        teamTwoScore:
          current.teamTwoScore +
          (teamNumber === 2 ? 1 : 0),

        possession:
          teamNumber === 1
            ? current.teamTwo
            : current.teamOne,

        players: current.players.map(player => ({
          ...player,
          goals:
            player.goals +
            (player.id === scorer?.id ? 1 : 0),
          assists:
            player.assists +
            (player.id === assister?.id ? 1 : 0),
        })),
      };

      const details = scorer
        ? `${scorer.name} scored${
            assister
              ? ` (assist: ${assister.name})`
              : ''
          }`
        : `${team} scored`;

      return addUpdate(
        next,
        `${details}! Score: ${next.teamOneScore}-${next.teamTwoScore}.`
      );
    });
  }

  function recordTurnover() {
    updateGame(current => {
      if (current.status === 'Final') return current;

      const offenseTeam =
        current.possession === current.teamOne ? 1 : 2;

      const player = current.players.find(item =>
        item.id === Number(turnoverPlayerId) &&
        item.team === offenseTeam
      );

      const otherTeam =
        offenseTeam === 1
          ? current.teamTwo
          : current.teamOne;

      return addUpdate(
        {
          ...current,
          possession: otherTeam,
          players: current.players.map(item => ({
            ...item,
            turnovers:
              item.turnovers +
              (item.id === player?.id ? 1 : 0),
          })),
        },
        `${
          player ? player.name : current.possession
        } turned it over. ${otherTeam} gained possession.`
      );
    });

    setTurnoverPlayerId('');
  }

  function finishGame() {
    setSession(current => {
      if (current.currentGame.status === 'Final') {
        return current;
      }

      const finished = addUpdate(
        {
          ...current.currentGame,
          status: 'Final',
        },
        'The game has ended.'
      );

      return {
        currentGame: finished,
        history: addToHistory(
          current.history,
          finished
        ),
      };
    });
  }

  function resetGame() {
    setSession(current => ({
      currentGame: initialGame,
      history: addToHistory(
        current.history,
        current.currentGame
      ),
    }));

    setTurnoverPlayerId('');
    setPlayerName('');
    setPlayerError('');
    setFormError('');
  }

  return (
    <main className="gamecast-page">
      <h2>Gamecast</h2>

      {/* Game Setup */}
      <section>
        <h3>Game Setup</h3>

        <button
          type="button"
          onClick={() => {
            setShowSetup(value => !value);
            setFormError('');
          }}
        >
          {showSetup
            ? 'Cancel Setup'
            : 'Create New Game'}
        </button>

        {showSetup && (
          <form
            className="game-setup-form"
            onSubmit={startNewGame}
          >
            <p className="game-hint">
              Starting another game saves your current
              matchup in History, even if unfinished.
              The sample demo is not archived.
            </p>

            <div className="setup-field">
              <label htmlFor="team-one-name">
                First team
              </label>
              <input
                id="team-one-name"
                value={teamOneInput}
                onChange={event =>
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
                value={teamTwoInput}
                onChange={event =>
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
                value={locationInput}
                onChange={event =>
                  setLocationInput(event.target.value)
                }
                placeholder="e.g. Provo, UT"
                maxLength={80}
              />
            </div>

            {formError && (
              <p
                role="alert"
                className="game-setup-error"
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

      {/* Game Information */}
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

        <p>
          Saved matchups:{' '}
          <strong>{session.history.length}</strong>
          {' · '}
          <Link to="/stats">
            View History on Stats
          </Link>
        </p>
      </section>

      <hr />

      {/* Team Rosters */}
      <section>
        <h3>Team Rosters</h3>

        <form
          className="roster-form"
          onSubmit={addPlayer}
        >
          <label>
            Team
            <select
              value={playerTeam}
              disabled={isFinished}
              onChange={event =>
                setPlayerTeam(event.target.value)
              }
            >
              <option value="1">{game.teamOne}</option>
              <option value="2">{game.teamTwo}</option>
            </select>
          </label>

          <label>
            Player name
            <input
              value={playerName}
              disabled={isFinished}
              maxLength={32}
              onChange={event =>
                setPlayerName(event.target.value)
              }
              placeholder="e.g. Alex"
              required
            />
          </label>

          <button
            type="submit"
            disabled={isFinished}
          >
            Add Player
          </button>
        </form>

        {playerError && (
          <p
            role="alert"
            className="game-setup-error"
          >
            {playerError}
          </p>
        )}

        <div className="roster-list">
          {[
            {
              name: game.teamOne,
              players: teamOnePlayers,
            },
            {
              name: game.teamTwo,
              players: teamTwoPlayers,
            },
          ].map(team => (
            <div key={team.name}>
              <h4>{team.name}</h4>

              {team.players.length ? (
                <ul>
                  {team.players.map(player => (
                    <li key={player.id}>
                      {player.name}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="game-hint">
                  No players added yet.
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      <hr />

      {/* Real Play-by-Play History */}
      <section>
        <h3>Live Game Updates</h3>

        <ul
          className="game-updates"
          aria-live="polite"
        >
          {game.updates.map(update => (
            <li key={update.id}>
              {update.text}
            </li>
          ))}
        </ul>
      </section>

      <hr />

      {/* Simulated WebSocket Messages */}
      <LiveActivity
        key={game.id}
        game={game}
      />

      <hr />

      {/* Game Field */}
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

        <div
          className="game-score"
          aria-live="polite"
        >
          <p>
            {game.teamOne}:{' '}
            <strong>{game.teamOneScore}</strong>
          </p>

          <p>
            {game.teamTwo}:{' '}
            <strong>{game.teamTwoScore}</strong>
          </p>
        </div>
      </section>

      {/* Game Controls */}
      <section>
        <h3>Game Controls</h3>

        <div className="score-controls">
          <ScoreControl
            teamName={game.teamOne}
            teamNumber={1}
            players={teamOnePlayers}
            disabled={isFinished}
            onScore={recordScore}
          />

          <ScoreControl
            teamName={game.teamTwo}
            teamNumber={2}
            players={teamTwoPlayers}
            disabled={isFinished}
            onScore={recordScore}
          />
        </div>

        {/* Turnover Tracking */}
        <div className="turnover-control">
          <label>
            Turnover by (optional)

            <select
              value={turnoverPlayerId}
              disabled={isFinished}
              onChange={event =>
                setTurnoverPlayerId(event.target.value)
              }
            >
              <option value="">
                Unassigned ({game.possession})
              </option>

              {possessionPlayers.map(player => (
                <option
                  value={player.id}
                  key={player.id}
                >
                  {player.name}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            disabled={isFinished}
            onClick={recordTurnover}
          >
            Record Turnover
          </button>
        </div>

        <div className="game-controls">
          <button
            type="button"
            disabled={isFinished}
            onClick={finishGame}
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
          Finishing a game saves it to History
          automatically. Reset Demo also saves
          the previous non-demo matchup.
        </p>
      </section>

      <hr />

      {/*  Mock Weather */}
      <GameWeather location={game.location} />
    </main>
  );
}