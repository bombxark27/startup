import React, { useEffect, useState } from 'react';
import { getMockWeather } from './weatherService';
import './gameWeather.css';

export function GameWeather({ location }) {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshCount, setRefreshCount] = useState(0);

  // Load new sample data when the location changes or Refresh is clicked.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setWeather(null);
    setError('');

    getMockWeather(location)
      .then((result) => {
        if (!cancelled) setWeather(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    // Prevent a slow response from updating a previous location's view.
    return () => { cancelled = true; };
  }, [location, refreshCount]);

  return (
    <section className="game-weather" aria-labelledby="game-weather-heading">
      <div className="weather-top-row">
        <div>
          <h3 id="game-weather-heading">Game Weather</h3>
          <p className="weather-demo-label">Sample conditions — not live weather</p>
        </div>
        <button
          type="button"
          onClick={() => setRefreshCount((count) => count + 1)}
          disabled={loading}
        >
          Refresh Sample
        </button>
      </div>

      <p>Game location: <strong>{location}</strong></p>

      {loading && <p role="status">Loading sample conditions...</p>}
      {!loading && error && <p role="alert" className="weather-error">{error}</p>}

      {!loading && weather && (
        <>
          <div className="weather-metrics">
            <div><span>Temperature</span><strong>{weather.temperatureF}°F</strong></div>
            <div><span>Conditions</span><strong>{weather.conditions}</strong></div>
            <div><span>Wind</span><strong>{weather.windMph} mph</strong></div>
            <div><span>Precipitation chance</span><strong>{weather.precipitationPercent}%</strong></div>
          </div>
          <p className="weather-footnote">
            Mock response generated at {weather.requestedAt}. These invented values
            are for demonstrating the interface and are not actual forecasts.
          </p>
        </>
      )}
    </section>
  );
}
