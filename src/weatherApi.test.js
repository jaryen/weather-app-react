import { parseForecast, searchCities, getForecast, formatTemp } from './weatherApi';
import { forecastResponse, geocodingResponse } from './testData';

function mockFetchResponse(body, ok = true, status = 200) {
    global.fetch = jest.fn().mockResolvedValue({
        ok,
        status,
        json: () => Promise.resolve(body),
    });
}

afterEach(() => {
    delete global.fetch;
});

describe('parseForecast', () => {
    const forecast = parseForecast(forecastResponse);

    test('parses current conditions', () => {
        expect(forecast.current).toEqual({
            time: '2026-11-29T17:30',
            temp: 41.4,
            feelsLike: 35.2,
            humidity: 76,
            windSpeed: 9.6,
            code: 3,
            isDay: false,
            description: 'Overcast',
        });
    });

    test('returns 5 daily cards starting today', () => {
        expect(forecast.daily).toHaveLength(5);
        expect(forecast.daily.map((d) => d.day)).toEqual(['Today', 'Monday', 'Tuesday', 'Wednesday', 'Thursday']);
        expect(forecast.daily[1]).toMatchObject({ high: 40.2, low: 31.1, description: 'Slight rain' });
    });

    test('returns 40 cards 3 hours apart starting at the current hour', () => {
        expect(forecast.hourly).toHaveLength(40);
        expect(forecast.hourly[0]).toMatchObject({ time: '2026-11-29T17:00', day: 'Sunday', hour: '5 PM' });
        expect(forecast.hourly[1]).toMatchObject({ time: '2026-11-29T20:00', hour: '8 PM' });
        expect(forecast.hourly[3]).toMatchObject({ time: '2026-11-30T02:00', day: 'Monday', hour: '2 AM' });
        expect(forecast.hourly[39].time).toBe('2026-12-04T14:00');
    });
});

describe('searchCities', () => {
    test('maps geocoding results to labelled options', async () => {
        mockFetchResponse(geocodingResponse);
        const cities = await searchCities('Detroit');
        expect(global.fetch.mock.calls[0][0]).toContain('geocoding-api.open-meteo.com/v1/search?name=Detroit');
        expect(cities).toEqual([
            { id: 4990729, name: 'Detroit', latitude: 42.33143, longitude: -83.04575, label: 'Detroit, Michigan, United States' },
            { id: 4962481, name: 'Detroit', latitude: 44.79257, longitude: -69.29671, label: 'Detroit, Maine, United States' },
        ]);
    });

    test('returns no results when the API finds nothing', async () => {
        mockFetchResponse({ generationtime_ms: 0.5 });
        expect(await searchCities('zzzz')).toEqual([]);
    });

    test('does not call the API for short queries', async () => {
        global.fetch = jest.fn();
        expect(await searchCities(' D ')).toEqual([]);
        expect(global.fetch).not.toHaveBeenCalled();
    });
});

describe('getForecast', () => {
    test('requests Fahrenheit data in the local timezone', async () => {
        mockFetchResponse(forecastResponse);
        await getForecast(42.33, -83.05);
        const url = global.fetch.mock.calls[0][0];
        expect(url).toContain('api.open-meteo.com/v1/forecast?latitude=42.33&longitude=-83.05');
        expect(url).toContain('temperature_unit=fahrenheit');
        expect(url).toContain('timezone=auto');
    });

    test('throws with the API reason on errors', async () => {
        mockFetchResponse({ error: true, reason: 'Daily API request limit exceeded.' }, false, 429);
        await expect(getForecast(0, 0)).rejects.toThrow('Forecast request failed (429): Daily API request limit exceeded.');
    });
});

test('formatTemp rounds and handles missing values', () => {
    expect(formatTemp(41.6)).toBe('42°F');
    expect(formatTemp(null)).toBe('--');
});
