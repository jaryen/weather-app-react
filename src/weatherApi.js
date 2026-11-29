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

    const cities = (data.results || []).map((result) => ({
        id: result.id,
        name: result.name,
        latitude: result.latitude,
        longitude: result.longitude,
        label: joinUniqueParts([result.name, result.admin1, result.country]),
        detailedLabel: joinUniqueParts([result.name, result.admin2, result.admin1, result.country]),
    }));

    // Towns with the same name in the same state/country also show their county.
    return cities.map(({ detailedLabel, ...city }) => {
        const isDuplicate = cities.some((other) => other.id !== city.id && other.label === city.label);
        return isDuplicate ? { ...city, label: detailedLabel } : city;
    });
}

function joinUniqueParts(parts) {
    return parts.filter((part, index) => part && parts.indexOf(part) === index).join(', ');
}

export async function reverseGeocode(latitude, longitude) {
    const params = new URLSearchParams({
        latitude: String(latitude),
        longitude: String(longitude),
        localityLanguage: 'en',
    });
    const data = await getJson(`${REVERSE_GEOCODING_URL}?${params}`, 'Location lookup');

    const name = data.city || data.locality || data.principalSubdivision;
    return joinUniqueParts([name, data.principalSubdivision, data.countryName]);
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
        // Open-Meteo formats local times with one fixed UTC offset for the whole
        // response, which is wrong after a daylight-saving change. Unix times are
        // formatted with the location's IANA time zone instead.
        timeformat: 'unixtime',
        // One extra day so the 3-hour cards can always cover a full 5 days from now.
        forecast_days: String(FORECAST_DAYS + 1),
    });
    const data = await getJson(`${FORECAST_URL}?${params}`, 'Forecast');
    return parseForecast(data);
}

function getDayName(isoDate) {
    const [year, month, day] = isoDate.split('-').map(Number);
    return DAYS[new Date(year, month - 1, day).getDay()];
}

// Local "YYYY-MM-DD" date of a Unix time, using the response's fixed offset
// (the same offset Open-Meteo uses to choose the daily forecast dates).
function getFixedOffsetDate(unixTime, utcOffsetSeconds) {
    return new Date((unixTime + utcOffsetSeconds) * 1000).toISOString().slice(0, 10);
}

function formatInTimeZone(unixTime, timeZone, utcOffsetSeconds, options) {
    try {
        return new Intl.DateTimeFormat('en-US', { ...options, timeZone }).format(unixTime * 1000);
    } catch (err) {
        // Unknown time zone name: fall back to the response's fixed offset.
        return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' })
            .format((unixTime + utcOffsetSeconds) * 1000);
    }
}

export function parseForecast(data) {
    const { current, hourly, daily } = data;
    const utcOffsetSeconds = data.utc_offset_seconds || 0;
    const timeZone = data.timezone || 'UTC';

    // First hourly slot containing the current time.
    let start = hourly.time.findIndex((time) => time > current.time - 3600);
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
            day: formatInTimeZone(hourly.time[i], timeZone, utcOffsetSeconds, { weekday: 'long' }),
            hour: formatInTimeZone(hourly.time[i], timeZone, utcOffsetSeconds, { hour: 'numeric', hour12: true }),
            temp: hourly.temperature_2m[i],
            code: hourly.weather_code[i],
            isDay: hourly.is_day[i] === 1,
            description: getWeatherDescription(hourly.weather_code[i]),
        });
    }

    const dailyDates = daily.time.map((time) => getFixedOffsetDate(time, utcOffsetSeconds));
    let today = dailyDates.indexOf(getFixedOffsetDate(current.time, utcOffsetSeconds));
    if (today === -1) {
        today = 0;
    }

    const dailyCards = [];
    for (let i = today; i < daily.time.length && dailyCards.length < FORECAST_DAYS; i++) {
        dailyCards.push({
            date: dailyDates[i],
            day: i === today ? 'Today' : getDayName(dailyDates[i]),
            high: daily.temperature_2m_max[i],
            low: daily.temperature_2m_min[i],
            code: daily.weather_code[i],
            description: getWeatherDescription(daily.weather_code[i]),
        });
    }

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
