// Sample Open-Meteo responses (timeformat=unixtime) used by the tests.
const HOUR = 60 * 60;

// Unix time of a local date/time at a fixed UTC offset.
export function toUnix(localDateTime, utcOffsetSeconds) {
    return Date.parse(`${localDateTime}:00Z`) / 1000 - utcOffsetSeconds;
}

export function buildForecastResponse({ timezone, utcOffsetSeconds, startDate, currentTime }) {
    const startTime = toUnix(`${startDate}T00:00`, utcOffsetSeconds);

    const hourly = { time: [], temperature_2m: [], weather_code: [], is_day: [] };
    for (let i = 0; i < 6 * 24; i++) {
        const localHour = i % 24;
        hourly.time.push(startTime + i * HOUR);
        hourly.temperature_2m.push(30 + localHour);
        hourly.weather_code.push(i % 2 === 0 ? 0 : 61);
        hourly.is_day.push(localHour >= 7 && localHour < 19 ? 1 : 0);
    }

    return {
        timezone,
        utc_offset_seconds: utcOffsetSeconds,
        current: {
            time: toUnix(currentTime, utcOffsetSeconds),
            interval: 900,
            temperature_2m: 41.4,
            apparent_temperature: 35.2,
            relative_humidity_2m: 76,
            wind_speed_10m: 9.6,
            weather_code: 3,
            is_day: 0,
        },
        hourly,
        daily: {
            time: [0, 1, 2, 3, 4, 5].map((day) => startTime + day * 24 * HOUR),
            weather_code: [3, 61, 71, 0, 95, 2],
            temperature_2m_max: [44.1, 40.2, 33.8, 38.5, 50.3, 47],
            temperature_2m_min: [35.6, 31.1, 25.4, 28.9, 39.7, 36],
        },
    };
}

export const forecastResponse = buildForecastResponse({
    timezone: 'America/Detroit',
    utcOffsetSeconds: -5 * HOUR,
    startDate: '2026-11-29',
    currentTime: '2026-11-29T17:30',
});

export const geocodingResponse = {
    results: [
        {
            id: 4990729,
            name: 'Detroit',
            latitude: 42.33143,
            longitude: -83.04575,
            country: 'United States',
            admin1: 'Michigan',
        },
        {
            id: 4962481,
            name: 'Detroit',
            latitude: 44.79257,
            longitude: -69.29671,
            country: 'United States',
            admin1: 'Maine',
        },
    ],
};
