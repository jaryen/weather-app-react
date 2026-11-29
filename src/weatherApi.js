import { getWeatherDescription } from './weatherCodes';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
// Open-Meteo has no reverse geocoding, so BigDataCloud's free, keyless
// client-side endpoint is used to name the user's current location.
const REVERSE_GEOCODING_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client';

export const FORECAST_DAYS = 5;
export const HOURS_BETWEEN_CARDS = 3;
const HOURLY_CARD_COUNT = (FORECAST_DAYS * 24) / HOURS_BETWEEN_CARDS;
const MIN_SEARCH_LENGTH = 2;

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

async function getJson(url, description, signal) {
    const response = await fetch(url, { signal });

    let data = null;
    try {
        data = await response.json();
    } catch (err) {
        data = null;
    }

    if (!response.ok || !data || data.error) {
        const reason = data && data.reason ? `: ${data.reason}` : '';
        throw new Error(`${description} request failed (${response.status})${reason}`);
    }

    return data;
}

export async function searchCities(query, signal) {
    const name = query.trim();
    if (name.length < MIN_SEARCH_LENGTH) {
        return [];
    }

    const params = new URLSearchParams({ name, count: '10', language: 'en', format: 'json' });
    const data = await getJson(`${GEOCODING_URL}?${params}`, 'City search', signal);

    return (data.results || []).map((result) => ({
        id: result.id,
        name: result.name,
        latitude: result.latitude,
        longitude: result.longitude,
        label: [result.name, result.admin1, result.country]
            .filter((part, index, parts) => part && parts.indexOf(part) === index)
            .join(', '),
    }));
}

export async function reverseGeocode(latitude, longitude) {
    const params = new URLSearchParams({
        latitude: String(latitude),
        longitude: String(longitude),
        localityLanguage: 'en',
    });
    const data = await getJson(`${REVERSE_GEOCODING_URL}?${params}`, 'Location lookup');

    const name = data.city || data.locality || data.principalSubdivision;
    return [name, data.principalSubdivision, data.countryName]
        .filter((part, index, parts) => part && parts.indexOf(part) === index)
        .join(', ');
}

export async function getForecast(latitude, longitude) {
    const params = new URLSearchParams({
        latitude: String(latitude),
        longitude: String(longitude),
        current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day',
        hourly: 'temperature_2m,weather_code,is_day',
        daily: 'weather_code,temperature_2m_max,temperature_2m_min',
        temperature_unit: 'fahrenheit',
        wind_speed_unit: 'mph',
        timezone: 'auto',
        // One extra day so the 3-hour cards can always cover a full 5 days from now.
        forecast_days: String(FORECAST_DAYS + 1),
    });
    const data = await getJson(`${FORECAST_URL}?${params}`, 'Forecast');
    return parseForecast(data);
}

// Open-Meteo returns local times like "2026-11-29" or "2026-11-29T17:00"
// (no offset) because of timezone=auto, so parse them as plain strings.
function getDayName(isoDateTime) {
    const [year, month, day] = isoDateTime.slice(0, 10).split('-').map(Number);
    return DAYS[new Date(year, month - 1, day).getDay()];
}

function getHourLabel(isoDateTime) {
    const hour = Number(isoDateTime.slice(11, 13));
    const suffix = hour < 12 ? 'AM' : 'PM';
    return `${hour % 12 === 0 ? 12 : hour % 12} ${suffix}`;
}

export function parseForecast(data) {
    const { current, hourly, daily } = data;

    const currentHour = current.time.slice(0, 13);
    let start = hourly.time.findIndex((time) => time.slice(0, 13) >= currentHour);
    if (start === -1) {
        start = 0;
    }

    const hourlyCards = [];
    for (
        let i = start;
        i < hourly.time.length && hourlyCards.length < HOURLY_CARD_COUNT;
        i += HOURS_BETWEEN_CARDS
    ) {
        hourlyCards.push({
            time: hourly.time[i],
            day: getDayName(hourly.time[i]),
            hour: getHourLabel(hourly.time[i]),
            temp: hourly.temperature_2m[i],
            code: hourly.weather_code[i],
            isDay: hourly.is_day[i] === 1,
            description: getWeatherDescription(hourly.weather_code[i]),
        });
    }

    const dailyCards = daily.time.slice(0, FORECAST_DAYS).map((date, i) => ({
        date,
        day: i === 0 ? 'Today' : getDayName(date),
        high: daily.temperature_2m_max[i],
        low: daily.temperature_2m_min[i],
        code: daily.weather_code[i],
        description: getWeatherDescription(daily.weather_code[i]),
    }));

    return {
        current: {
            time: current.time,
            temp: current.temperature_2m,
            feelsLike: current.apparent_temperature,
            humidity: current.relative_humidity_2m,
            windSpeed: current.wind_speed_10m,
            code: current.weather_code,
            isDay: current.is_day === 1,
            description: getWeatherDescription(current.weather_code),
        },
        daily: dailyCards,
        hourly: hourlyCards,
    };
}

export function formatTemp(temp) {
    return temp === null || temp === undefined ? '--' : `${Math.round(temp)}°F`;
}
