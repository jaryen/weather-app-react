// Sample Open-Meteo responses used by the tests.
function buildHourly(startDate, hours) {
    const time = [];
    const temperature_2m = [];
    const weather_code = [];
    const is_day = [];
    const start = new Date(`${startDate}T00:00:00Z`);
    for (let i = 0; i < hours; i++) {
        const date = new Date(start.getTime() + i * 60 * 60 * 1000);
        time.push(date.toISOString().slice(0, 16));
        temperature_2m.push(30 + (i % 24));
        weather_code.push(i % 2 === 0 ? 0 : 61);
        is_day.push(date.getUTCHours() >= 7 && date.getUTCHours() < 19 ? 1 : 0);
    }
    return { time, temperature_2m, weather_code, is_day };
}

export const forecastResponse = {
    current: {
        time: '2026-11-29T17:30',
        interval: 900,
        temperature_2m: 41.4,
        apparent_temperature: 35.2,
        relative_humidity_2m: 76,
        wind_speed_10m: 9.6,
        weather_code: 3,
        is_day: 0,
    },
    hourly: buildHourly('2026-11-29', 144),
    daily: {
        time: ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'],
        weather_code: [3, 61, 71, 0, 95, 2],
        temperature_2m_max: [44.1, 40.2, 33.8, 38.5, 50.3, 47],
        temperature_2m_min: [35.6, 31.1, 25.4, 28.9, 39.7, 36],
    },
};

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
