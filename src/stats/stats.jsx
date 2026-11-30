
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { loadSession } from '../gamecast/gameStorage';
import './stats.css';

function savedDate(date) {
  if (!date) return 'Date unavailable';

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? 'Date unavailable'
    : parsed.toLocaleDateString();
}

export function Stats() {
  const [session, setSession] = useState(loadSession);

  // Game history selection and filters
  const [selectedId, setSelectedId] = useState(null);
  const [historySearch, setHistorySearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Player statistics filters
  const [playerSearch, setPlayerSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState('all');
  const [sortBy, setSortBy] = useState('goals');

  // Refresh if another browser tab updates saved games.
  useEffect(() => {
    const refresh = () => setSession(loadSession());

    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);

    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  // Filter the saved game history.
  const savedGames = useMemo(() => {
    const query = historySearch.trim().toLowerCase();

    return session.history.filter(game => {
      const teams = `${game.teamOne} ${game.teamTwo}`.toLowerCase();

      const matchesName = teams.includes(query);

      const matchesStatus =
        statusFilter === 'all' ||
        game.status === statusFilter;

      return matchesName && matchesStatus;
    });
  }, [session.history, historySearch, statusFilter]);

  // Determine which game is currently being viewed.
  const selectedGame = selectedId === null
    ? session.currentGame
    : session.history.find(game => game.id === selectedId)
      || session.currentGame;

  // Search, filter, and sort player statistics.
  const visiblePlayers = useMemo(() => {
    const query = playerSearch.trim().toLowerCase();

    return selectedGame.players
      .filter(player =>
        player.name.toLowerCase().includes(query)
      )
      .filter(player =>
        teamFilter === 'all' ||
        player.team === Number(teamFilter)
      )
      .sort((a, b) => {
        if (sortBy === 'name') {
          return (
            a.name.localeCompare(b.name) ||
            a.team - b.team
          );
        }

        return (
          b[sortBy] - a[sortBy] ||
          a.name.localeCompare(b.name)
        );
      });
  }, [selectedGame, playerSearch, teamFilter, sortBy]);

  // Goals attributed to individual players.
  const attributedGoals = selectedGame.players.reduce(
    (total, player) => total + player.goals,
    0
  );

  // Select a game and reset player filters.
  function showGame(id) {
    setSelectedId(id);
    setPlayerSearch('');
    setTeamFilter('all');
    setSortBy('goals');
  }

  return (
    <main className="stats-page">
      <h2>Stats &amp; Game History</h2>

      {/* Saved Game History */}
      <section>
        <h3>
          Saved Matchups ({session.history.length})
        </h3>

        <div className="stats-filters">
          <label htmlFor="history-search">
            Find a matchup

            <input
              id="history-search"
              type="search"
              value={historySearch}
              onChange={event =>
                setHistorySearch(event.target.value)
              }
              placeholder="Search by team name"
            />
          </label>

          <label htmlFor="history-status">
            Status

            <select
              id="history-status"
              value={statusFilter}
              onChange={event =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="all">All games</option>
              <option value="Final">Final</option>
              <option value="In Progress">
                In progress
              </option>
            </select>
          </label>
        </div>

        {session.history.length === 0 ? (
          <p>
            No saved games yet. Finish a game or start
            a new matchup in Gamecast.
          </p>
        ) : savedGames.length === 0 ? (
          <p>
            No saved matchups match those filters.
          </p>
        ) : (
          <>
            <p className="stats-note">
              Showing {savedGames.length} of{' '}
              {session.history.length} saved matchups.
            </p>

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
                  {savedGames.map(game => (
                    <tr
                      key={game.id}
                      className={
                        selectedId === game.id
                          ? 'selected-game'
                          : ''
                      }
                    >
                      <td>
                        {savedDate(game.archivedAt)}
                      </td>

                      <td>
                        {game.teamOne} vs {game.teamTwo}
                      </td>

                      <td>
                        {game.teamOneScore}–
                        {game.teamTwoScore}
                      </td>

                      <td>{game.status}</td>

                      <td>
                        <button
                          type="button"
                          onClick={() => showGame(game.id)}
                          aria-label={
                            `View ${game.teamOne} versus ` +
                            `${game.teamTwo} details`
                          }
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Game Details */}
      <section>
        <div className="stats-heading-row">
          <h3>
            {selectedId === null
              ? 'Current Game'
              : 'Saved Game Details'}
          </h3>

          {selectedId !== null && (
            <button
              type="button"
              onClick={() => showGame(null)}
            >
              Show Current Game
            </button>
          )}
        </div>

        <h4>
          {selectedGame.teamOne} vs{' '}
          {selectedGame.teamTwo}
        </h4>

        <p>
          {selectedGame.location} · {selectedGame.status}
        </p>

        {/* Game Summary */}
        <div className="stats-summary">
          <div>
            <span>Game score</span>

            <strong>
              {selectedGame.teamOneScore}–
              {selectedGame.teamTwoScore}
            </strong>
          </div>

          <div>
            <span>Players on rosters</span>

            <strong>
              {selectedGame.players.length}
            </strong>
          </div>

          <div>
            <span>Player-attributed goals</span>

            <strong>{attributedGoals}</strong>
          </div>
        </div>

        {/* Player Statistics */}
        <h4>Player Statistics</h4>

        <p className="stats-note">
          Team-only points recorded without a player
          are not counted as individual goals.
        </p>

        <div className="stats-filters">
          <label htmlFor="player-search">
            Search players

            <input
              id="player-search"
              type="search"
              value={playerSearch}
              onChange={event =>
                setPlayerSearch(event.target.value)
              }
              placeholder="Player name"
            />
          </label>

          <label htmlFor="player-team">
            Team

            <select
              id="player-team"
              value={teamFilter}
              onChange={event =>
                setTeamFilter(event.target.value)
              }
            >
              <option value="all">Both teams</option>
              <option value="1">
                {selectedGame.teamOne}
              </option>
              <option value="2">
                {selectedGame.teamTwo}
              </option>
            </select>
          </label>

          <label htmlFor="player-sort">
            Sort players

            <select
              id="player-sort"
              value={sortBy}
              onChange={event =>
                setSortBy(event.target.value)
              }
            >
              <option value="goals">Most goals</option>
              <option value="assists">Most assists</option>
              <option value="turnovers">
                Most turnovers
              </option>
              <option value="name">Name (A–Z)</option>
            </select>
          </label>
        </div>

        {selectedGame.players.length === 0 ? (
          <p>
            No players tracked for this game.{' '}
            <Link to="/gamecast">
              Add players in Gamecast
            </Link>.
          </p>
        ) : visiblePlayers.length === 0 ? (
          <p>No players match your filters.</p>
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
                {visiblePlayers.map(player => (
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
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Expandable Play-by-Play */}
        <details className="stats-events">
          <summary>
            Play-by-Play (
            {selectedGame.updates.length} events)
          </summary>

          <ul>
            {selectedGame.updates.map(event => (
              <li key={event.id}>
                {event.text}
              </li>
            ))}
          </ul>
        </details>

        {selectedId !== null && (
          <p className="stats-note">
            Saved game snapshots are read-only.
          </p>
        )}
      </section>
    </main>
  );
}