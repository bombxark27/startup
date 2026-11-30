const sampleCities = [
  { keywords: ['provo'], temperatureF: 68, conditions: 'Partly cloudy', windMph: 9, precipitationPercent: 15 },
  { keywords: ['salt lake'], temperatureF: 64, conditions: 'Clear', windMph: 6, precipitationPercent: 5 },
  { keywords: ['denver'], temperatureF: 61, conditions: 'Cloudy', windMph: 12, precipitationPercent: 20 },
  { keywords: ['seattle'], temperatureF: 56, conditions: 'Light rain', windMph: 7, precipitationPercent: 55 },
];

export function getMockWeather(location) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const city = location?.trim() || '';

      if (!city || city.toLowerCase() === 'location not specified') {
        reject(new Error('Enter a location when creating a game to see sample weather.'));
        return;
      }

      const normalized = city.toLowerCase();
      const knownCity = sampleCities.find(sample =>
        sample.keywords.some(keyword => normalized.includes(keyword))
      );

      const seed = [...normalized].reduce((total, char) => total + char.charCodeAt(0), 0);
      const conditions = ['Clear', 'Partly cloudy', 'Cloudy', 'Light rain'];
      const fallback = {
        temperatureF: 55 + (seed % 27),
        conditions: conditions[seed % conditions.length],
        windMph: 3 + (seed % 15),
        precipitationPercent: (seed % 9) * 5,
      };

      const sample = knownCity ? {
        temperatureF: knownCity.temperatureF,
        conditions: knownCity.conditions,
        windMph: knownCity.windMph,
        precipitationPercent: knownCity.precipitationPercent,
      } : fallback;

      resolve({
        location: city,
        ...sample,
        requestedAt: new Date().toLocaleTimeString(),
      });
    }, 450);
  });
}
