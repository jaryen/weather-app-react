import UilSun from '@iconscout/react-unicons/icons/uil-sun';
import UilMoon from '@iconscout/react-unicons/icons/uil-moon';
import UilCloudSun from '@iconscout/react-unicons/icons/uil-cloud-sun';
import UilCloudMoon from '@iconscout/react-unicons/icons/uil-cloud-moon';
import UilClouds from '@iconscout/react-unicons/icons/uil-clouds';
import UilCloudDrizzle from '@iconscout/react-unicons/icons/uil-cloud-drizzle';
import UilCloudRain from '@iconscout/react-unicons/icons/uil-cloud-rain';
import UilCloudHail from '@iconscout/react-unicons/icons/uil-cloud-hail';
import UilCloudShowersHeavy from '@iconscout/react-unicons/icons/uil-cloud-showers-heavy';
import UilSnowflake from '@iconscout/react-unicons/icons/uil-snowflake';
import UilThunderstorm from '@iconscout/react-unicons/icons/uil-thunderstorm';

// WMO weather interpretation codes used by Open-Meteo.
// https://open-meteo.com/en/docs#weathervariables
const WEATHER_CODES = {
    0: { description: 'Clear sky', icon: UilSun, nightIcon: UilMoon },
    1: { description: 'Mainly clear', icon: UilCloudSun, nightIcon: UilCloudMoon },
    2: { description: 'Partly cloudy', icon: UilCloudSun, nightIcon: UilCloudMoon },
    3: { description: 'Overcast', icon: UilClouds },
    45: { description: 'Fog', icon: UilClouds },
    48: { description: 'Depositing rime fog', icon: UilClouds },
    51: { description: 'Light drizzle', icon: UilCloudDrizzle },
    53: { description: 'Moderate drizzle', icon: UilCloudDrizzle },
    55: { description: 'Dense drizzle', icon: UilCloudDrizzle },
    56: { description: 'Light freezing drizzle', icon: UilCloudHail },
    57: { description: 'Dense freezing drizzle', icon: UilCloudHail },
    61: { description: 'Slight rain', icon: UilCloudRain },
    63: { description: 'Moderate rain', icon: UilCloudRain },
    65: { description: 'Heavy rain', icon: UilCloudRain },
    66: { description: 'Light freezing rain', icon: UilCloudHail },
    67: { description: 'Heavy freezing rain', icon: UilCloudHail },
    71: { description: 'Slight snow fall', icon: UilSnowflake },
    73: { description: 'Moderate snow fall', icon: UilSnowflake },
    75: { description: 'Heavy snow fall', icon: UilSnowflake },
    77: { description: 'Snow grains', icon: UilSnowflake },
    80: { description: 'Slight rain showers', icon: UilCloudShowersHeavy },
    81: { description: 'Moderate rain showers', icon: UilCloudShowersHeavy },
    82: { description: 'Violent rain showers', icon: UilCloudShowersHeavy },
    85: { description: 'Slight snow showers', icon: UilSnowflake },
    86: { description: 'Heavy snow showers', icon: UilSnowflake },
    95: { description: 'Thunderstorm', icon: UilThunderstorm },
    96: { description: 'Thunderstorm with slight hail', icon: UilThunderstorm },
    99: { description: 'Thunderstorm with heavy hail', icon: UilThunderstorm },
};

const UNKNOWN_WEATHER = { description: 'Unknown', icon: UilClouds };

export function getWeatherDescription(code) {
    return (WEATHER_CODES[code] || UNKNOWN_WEATHER).description;
}

export function WeatherIcon({ code, isDay = true, size = 64, color = '#61DAFB' }) {
    const weather = WEATHER_CODES[code] || UNKNOWN_WEATHER;
    const Icon = !isDay && weather.nightIcon ? weather.nightIcon : weather.icon;
    return <Icon size={size} color={color} aria-label={weather.description} />;
}
