export interface WeatherStatus {
  name: string;
  configured: boolean;
  openWeatherConfigured: boolean;
  mode: string;
  notes: string;
}

export function getWeatherStatus(): WeatherStatus {
  const openWeatherConfigured = Boolean(process.env.OPENWEATHER_API_KEY?.trim());
  return {
    name: 'Weather Advisory Provider',
    configured: true,
    openWeatherConfigured,
    mode: openWeatherConfigured ? 'OpenWeatherMap + Open-Meteo' : 'Open-Meteo Live Meteorological API',
    notes: openWeatherConfigured
      ? 'OpenWeatherMap API key detected alongside Open-Meteo.'
      : 'Using Open-Meteo live meteorological API (no API key required). Optional OPENWEATHER_API_KEY is not set.',
  };
}

function weatherCodeToCondition(code: number): string {
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Partly cloudy';
  if (code <= 48) return 'Fog or mist';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow or sleet';
  if (code <= 82) return 'Rain showers';
  if (code <= 99) return 'Thunderstorm';
  return 'Variable conditions';
}

function computeAgronomyAdvisories(params: {
  tempC: number;
  humidity: number;
  windKmh: number;
  rainProb: number;
  precipMm: number;
}) {
  const { tempC, humidity, windKmh, rainProb, precipMm } = params;

  const plantingConsiderations: string[] = [];
  if (rainProb >= 60 || precipMm >= 10) {
    plantingConsiderations.push(
      'Moderate-to-high rainfall expected. Avoid sowing small-seeded crops into waterlogged ridges; ensure drainage channels are clear.'
    );
  } else if (tempC >= 34 && rainProb < 20) {
    plantingConsiderations.push(
      'High daytime heat and low rain probability. Schedule transplanting for late afternoon and apply organic mulch to conserve topsoil moisture.'
    );
  } else {
    plantingConsiderations.push(
      'Favourable temperature and moisture window for planting cassava stakes, maize, and cowpea in well-prepared soil.'
    );
  }

  const irrigationGuidance: string[] = [];
  if (precipMm >= 8 || rainProb >= 70) {
    irrigationGuidance.push(
      'Natural rainfall is likely sufficient today. Pause supplemental irrigation to prevent root rot and nutrient leaching.'
    );
  } else if (humidity < 45 || tempC >= 32) {
    irrigationGuidance.push(
      'Elevated evapotranspiration risk. Irrigate early morning (06:00–08:30) or dusk at the root zone to minimize evaporation loss.'
    );
  } else {
    irrigationGuidance.push(
      'Check topsoil moisture at 5 cm depth before watering; maintain steady moisture for flowering tomato, pepper, and leafy vegetables.'
    );
  }

  const sprayingGuidance: string[] = [];
  if (windKmh > 15) {
    sprayingGuidance.push(
      `Wind speed (${Math.round(windKmh)} km/h) is too high for foliar spraying—drift risk is elevated. Postpone spraying until wind drops below 12 km/h.`
    );
  } else if (rainProb >= 50) {
    sprayingGuidance.push(
      `Rain probability is ${rainProb}%. Foliar treatments may wash off before absorption; wait for a dry 4-hour window.`
    );
  } else {
    sprayingGuidance.push(
      'Low wind and low immediate wash-off risk. Follow product label instructions, wear protective equipment, and spray during cooler morning hours.'
    );
  }

  const alerts: Array<{ title: string; level: 'info' | 'warning' | 'critical'; detail: string }> = [];
  if (humidity >= 80 && tempC >= 20 && tempC <= 32) {
    alerts.push({
      title: 'High Fungal Disease Pressure Window',
      level: 'warning',
      detail:
        'High relative humidity and warm temperatures favour late blight on tomato/pepper and black pod on cocoa. Inspect lower leaves and improve canopy airflow.',
    });
  }
  if (rainProb >= 80 || precipMm >= 25) {
    alerts.push({
      title: 'Heavy Rainfall & Runoff Advisory',
      level: 'critical',
      detail:
        'Heavy precipitation forecast. Inspect field trenches, protect harvested produce from moisture, and delay fertilizer top-dressing.',
    });
  }
  if (tempC >= 36) {
    alerts.push({
      title: 'Heat Stress Advisory',
      level: 'warning',
      detail:
        'Daytime temperatures may stress shallow-rooted vegetable seedlings. Use shade cloth or straw mulch where available.',
    });
  }
  if (alerts.length === 0) {
    alerts.push({
      title: 'Stable Field Conditions',
      level: 'info',
      detail: 'No extreme meteorological stress detected in the current window. Continue routine field scouting.',
    });
  }

  return { plantingConsiderations, irrigationGuidance, sprayingGuidance, alerts };
}

export async function fetchLiveWeatherAdvisory(lat: number, lon: number, locationName: string) {
  const openWeatherKey = process.env.OPENWEATHER_API_KEY?.trim();

  const meteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
    lat
  )}&longitude=${encodeURIComponent(
    lon
  )}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max&timezone=auto`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  const meteoResp = await fetch(meteoUrl, { signal: controller.signal });
  clearTimeout(timeout);

  if (!meteoResp.ok) {
    return {
      ok: false as const,
      statusCode: 502,
      error: `Weather provider returned status ${meteoResp.status}.`,
      openWeatherConfigured: Boolean(openWeatherKey),
    };
  }

  const meteoData = (await meteoResp.json()) as {
    current?: {
      temperature_2m: number;
      relative_humidity_2m: number;
      precipitation: number;
      weather_code: number;
      wind_speed_10m: number;
    };
    daily?: {
      time: string[];
      weather_code: number[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      precipitation_probability_max: number[];
      precipitation_sum: number[];
      wind_speed_10m_max: number[];
    };
  };

  if (!meteoData.current || !meteoData.daily) {
    return {
      ok: false as const,
      statusCode: 502,
      error: 'Incomplete forecast returned by meteorological provider.',
      openWeatherConfigured: Boolean(openWeatherKey),
    };
  }

  const todayRainProb = meteoData.daily.precipitation_probability_max?.[0] ?? 0;
  const todayPrecip = meteoData.daily.precipitation_sum?.[0] ?? meteoData.current.precipitation ?? 0;

  const advisories = computeAgronomyAdvisories({
    tempC: meteoData.current.temperature_2m,
    humidity: meteoData.current.relative_humidity_2m,
    windKmh: meteoData.current.wind_speed_10m,
    rainProb: todayRainProb,
    precipMm: todayPrecip,
  });

  const daily = meteoData.daily.time.map((dateStr, idx) => ({
    date: dateStr,
    condition: weatherCodeToCondition(meteoData.daily!.weather_code[idx] ?? 0),
    weatherCode: meteoData.daily!.weather_code[idx] ?? 0,
    tempMaxC: meteoData.daily!.temperature_2m_max[idx] ?? 0,
    tempMinC: meteoData.daily!.temperature_2m_min[idx] ?? 0,
    rainProbability: meteoData.daily!.precipitation_probability_max[idx] ?? 0,
    precipitationMm: meteoData.daily!.precipitation_sum[idx] ?? 0,
    windMaxKmh: meteoData.daily!.wind_speed_10m_max[idx] ?? 0,
  }));

  return {
    ok: true as const,
    data: {
      locationName,
      lat,
      lon,
      provider: 'Open-Meteo Meteorological Service',
      openWeatherConfigured: Boolean(openWeatherKey),
      fetchedAt: new Date().toISOString(),
      current: {
        temperatureC: meteoData.current.temperature_2m,
        humidity: meteoData.current.relative_humidity_2m,
        windSpeedKmh: meteoData.current.wind_speed_10m,
        precipitationMm: meteoData.current.precipitation,
        rainProbability: todayRainProb,
        condition: weatherCodeToCondition(meteoData.current.weather_code),
        weatherCode: meteoData.current.weather_code,
      },
      daily,
      advisories,
    },
  };
}
