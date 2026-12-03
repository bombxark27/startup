import React, { useEffect, useState } from 'react';
import { getWeather } from './weatherService';
import './gameWeather.css';

function formatMeasurement(value, unit) {
  return value === null || value === undefined
    ? 'Unavailable'
    : `${value}${unit}`;
}

export function GameWeather({ location }) {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshCount, setRefreshCount] = useState(0);

  // Retrieve weather when the location changes
  // or the Refresh Weather button is clicked.
  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setWeather(null);
    setError('');

    getWeather(location, controller.signal)
      .then(result => {
        if (!controller.signal.aborted) {
          setWeather(result);
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    // Cancel requests when changing locations
    // or leaving the Gamecast page.
    return () => controller.abort();
  }, [location, refreshCount]);

  return (
    <section
      className="game-weather"
      aria-labelledby="game-weather-heading"
    >
      <div className="weather-top-row">
        <div>
          <h3 id="game-weather-heading">
            Game Weather
          </h3>

          <p className="weather-demo-label">
            Current conditions powered by Open-Meteo
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setRefreshCount(count => count + 1)
          }
          disabled={loading}
        >
          {loading
            ? 'Loading Weather...'
            : 'Refresh Weather'}
        </button>
      </div>

      <p>
        Game location: <strong>{location}</strong>
      </p>

      {loading && (
        <p role="status">
          Retrieving current weather conditions...
        </p>
      )}

      {!loading && error && (
        <p
          role="alert"
          className="weather-error"
        >
          {error}
        </p>
      )}

      {!loading && weather && (
        <>
          <p>
            Weather for:{' '}
            <strong>{weather.location}</strong>
          </p>

          <div className="weather-metrics">
            <div>
              <span>Temperature</span>

              <strong>
                {formatMeasurement(
                  weather.temperatureF,
                  '°F'
                )}
              </strong>
            </div>

            <div>
              <span>Conditions</span>

              <strong>
                {weather.conditions}
              </strong>
            </div>

            <div>
              <span>Wind Speed</span>

              <strong>
                {formatMeasurement(
                  weather.windMph,
                  ' mph'
                )}
              </strong>
            </div>

            <div>
              <span>Wind Direction (from)</span>

              <strong>
                {weather.windDirection}
              </strong>
            </div>

            <div>
              <span>Wind Gusts</span>

              <strong>
                {formatMeasurement(
                  weather.windGustMph,
                  ' mph'
                )}
              </strong>
            </div>

            <div>
              <span>Today's Peak Precipitation Chance</span>

              <strong>
                {formatMeasurement(
                  weather.precipitationPercent,
                  '%'
                )}
              </strong>
            </div>
          </div>

          <p className="weather-footnote">
            Conditions as of{' '}
            {weather.weatherTime?.replace('T', ' ')}{' '}
            {weather.timezone}.
            Retrieved at {weather.requestedAt}.
          </p>
        </>
      )}

      <p className="weather-footnote">
        Weather data provided by{' '}

        <a
          href="https://open-meteo.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Open-Meteo
        </a>
        . Location data provided by{' '}

        <a
          href="https://www.geonames.org/"
          target="_blank"
          rel="noopener noreferrer"
        >
          GeoNames
        </a>
        .
      </p>
    </section>
  );
}