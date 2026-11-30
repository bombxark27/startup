import React, { useCallback, useEffect, useRef, useState } from 'react';
import './liveActivity.css';

// This component MOCKS incoming WebSocket messages.
// It does not connect to a server or change the real game score.
export function LiveActivity({ game }) {
  const [streaming, setStreaming] = useState(true);
  const [messages, setMessages] = useState([]);
  const nextMessageId = useRef(0);
  const isFinished = game.status === 'Final';

  // Build one fake incoming notification based on the current game.
  const receiveSampleMessage = useCallback(() => {
    const id = ++nextMessageId.current;

    const samples = [
      `Mock viewer received score: ${game.teamOne} ${game.teamOneScore}–${game.teamTwoScore} ${game.teamTwo}.`,
      `Mock viewer received possession update: ${game.possession}.`,
      `Mock viewer is following ${game.teamOne} vs ${game.teamTwo}.`,
    ];

    const message = {
      id,
      time: new Date().toLocaleTimeString(),
      text: samples[(id - 1) % samples.length],
    };

    // Keep only the most recent eight sample messages.
    setMessages(current => [message, ...current].slice(0, 8));
  }, [
    game.teamOne,
    game.teamTwo,
    game.teamOneScore,
    game.teamTwoScore,
    game.possession,
  ]);

  useEffect(() => {
    if (!streaming || isFinished) return;

    // Simulate receiving a WebSocket message every 5 seconds.
    const intervalId = window.setInterval(
      receiveSampleMessage,
      5000
    );

    // Stop the interval when paused, finished, or unmounted.
    return () => window.clearInterval(intervalId);
  }, [streaming, isFinished, receiveSampleMessage]);

  const status = isFinished
    ? 'Stopped (game finished)'
    : streaming
      ? 'Connected (simulated)'
      : 'Paused';

  return (
    <section
      className="live-activity"
      aria-labelledby="live-activity-title"
    >
      <div className="live-activity-heading">
        <div>
          <h3 id="live-activity-title">
            Simulated Live Feed
          </h3>

          <p className="live-activity-note">
            Incoming WebSocket-style messages
            (demo only; no real peers).
          </p>
        </div>

        <strong
          className="live-activity-status"
          role="status"
        >
          {status}
        </strong>
      </div>

      <div className="live-activity-actions">
        <button
          type="button"
          disabled={isFinished}
          onClick={() =>
            setStreaming(current => !current)
          }
        >
          {streaming
            ? 'Pause Simulation'
            : 'Resume Simulation'}
        </button>

        <button
          type="button"
          disabled={!streaming || isFinished}
          onClick={receiveSampleMessage}
        >
          Receive Test Message
        </button>

        <button
          type="button"
          disabled={messages.length === 0}
          onClick={() => setMessages([])}
        >
          Clear Feed
        </button>
      </div>

      {messages.length === 0 ? (
        <p className="live-activity-note">
          {isFinished
            ? 'The game is finished, so simulated messages are stopped.'
            : streaming
              ? 'Waiting for a sample message (about every 5 seconds)...'
              : 'Simulation paused. Resume to receive new sample messages.'}
        </p>
      ) : (
        <ul
          className="live-activity-messages"
          aria-live="polite"
          aria-relevant="additions"
        >
          {messages.map(message => (
            <li key={message.id}>
              <time>{message.time}</time>{' '}
              {message.text}
            </li>
          ))}
        </ul>
      )}

      <p className="live-activity-note">
        Simulated notifications do not change game scores,
        player statistics, saved history, or the real
        play-by-play.
      </p>
    </section>
  );
}