import React from "react";
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import { WeatherIcon } from './weatherCodes';
import { formatTemp } from './weatherApi';

// Shows the current conditions for the selected location.
function GetWeatherData({ status, error, location, forecast }) {
    if (status === 'locating') {
        return <p>Finding your location...</p>;
    }

    if (status === 'loading') {
        return <p>Please wait...</p>;
    }

    if (status === 'error') {
        return <Alert severity="error" sx={{ mt: 3, textAlign: 'left' }}>{error}</Alert>;
    }

    if (status !== 'ready' || !forecast || !location) {
        return (
            <p>
                {error ? `${error} ` : ''}
                Search for a city to see its weather.
            </p>
        );
    }

    const { current, daily } = forecast;
    const today = daily[0];

    return (
        <div>
            <Typography variant="h4" component="h2" sx={{ mt: 3 }}>
                {location.name}
            </Typography>
            <WeatherIcon code={current.code} isDay={current.isDay} size={100} />
            <Typography variant="h2" component="p">
                {formatTemp(current.temp)}
            </Typography>
            <Typography variant="h6" component="p">
                {current.description}
            </Typography>
            {today && (
                <p>High: {formatTemp(today.high)} | Low: {formatTemp(today.low)}</p>
            )}
            <p>
                Feels like: {formatTemp(current.feelsLike)} | Humidity: {Math.round(current.humidity)}% | Wind: {Math.round(current.windSpeed)} mph
            </p>
            <p>Coordinates: {location.latitude.toFixed(2)}, {location.longitude.toFixed(2)}</p>
        </div>
    );
}

export default GetWeatherData;
