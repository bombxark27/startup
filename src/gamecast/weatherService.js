const GEOCODING_API =
  'https://geocoding-api.open-meteo.com/v1/search';

const WEATHER_API =
  'https://api.open-meteo.com/v1/forecast';

// Convert WMO weather codes into readable descriptions.
function weatherDescription(code) {
  const descriptions = {
    0: 'Clear',
    1: 'Mostly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Freezing fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Heavy drizzle',
    56: 'Light freezing drizzle',
    57: 'Heavy freezing drizzle',
    61: 'Light rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    66: 'Light freezing rain',
    67: 'Heavy freezing rain',
    71: 'Light snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Light rain showers',
    81: 'Moderate rain showers',
    82: 'Heavy rain showers',
    85: 'Light snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with light hail',
    99: 'Thunderstorm with heavy hail',
  };

  return descriptions[code] || 'Unknown conditions';
}

// Convert wind direction from degrees to a compass direction.
function compassDirection(degrees) {
  if (!Number.isFinite(degrees)) {
    return 'N/A';
  }

  const directions = [
    'N', 'NE', 'E', 'SE',
    'S', 'SW', 'W', 'NW',
  ];

  return directions[
    Math.round(degrees / 45) % 8
  ];
}

// Round measurements without converting missing values to zero.
function roundMeasurement(value) {
  return Number.isFinite(value)
    ? Math.round(value)
    : null;
}

// Retrieve JSON from a third-party API.
async function fetchWeatherData(url, signal) {
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(
      `Weather service request failed (${response.status}).`
    );
  }

  const data = await response.json();

  if (data.error) {
    throw new Error(
      data.reason || 'Weather service unavailable.'
    );
  }

  return data;
}

// Retrieve actual weather conditions for a game location.
export async function getWeather(location, signal) {
  const city = location?.trim() || '';

  if (
    !city ||
    city.toLowerCase() === 'location not specified'
  ) {
    throw new Error(
      'Enter a location when creating a game to see weather conditions.'
    );
  }

  // Step 1: Convert the location into coordinates.
  const geocodingParams = new URLSearchParams({
    name: city,
    count: '5',
    language: 'en',
    format: 'json',
  });

  const locationData = await fetchWeatherData(
    `${GEOCODING_API}?${geocodingParams}`,
    signal
  );

  if (!locationData.results?.length) {
    throw new Error(
      `Location "${city}" not found. Try entering a city and state.`
    );
  }

  const place = locationData.results[0];

  // Step 2: Retrieve weather using those coordinates.
  const weatherParams = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),

    current: [
      'temperature_2m',
      'weather_code',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
    ].join(','),

    daily: 'precipitation_probability_max',

    temperature_unit: 'fahrenheit',
    wind_speed_unit: 'mph',
    timezone: 'auto',
    forecast_days: '1',
  });

  const weatherData = await fetchWeatherData(
    `${WEATHER_API}?${weatherParams}`,
    signal
  );

  const current = weatherData.current;

  if (!current) {
    throw new Error(
      'Current weather conditions are unavailable.'
    );
  }

  // Step 3: Format the response for GameWeather.
  return {
    location: [
      place.name,
      place.admin1,
      place.country,
    ].filter(Boolean).join(', '),

    temperatureF: roundMeasurement(
      current.temperature_2m
    ),

    conditions: weatherDescription(
      current.weather_code
    ),

    windMph: roundMeasurement(
      current.wind_speed_10m
    ),

    windDirection: compassDirection(
      current.wind_direction_10m
    ),

    windGustMph: roundMeasurement(
      current.wind_gusts_10m
    ),

    precipitationPercent: roundMeasurement(
      weatherData.daily?.precipitation_probability_max?.[0]
    ),

    weatherTime: current.time,

    timezone: weatherData.timezone_abbreviation,

    requestedAt: new Date().toLocaleTimeString(),
  };
}