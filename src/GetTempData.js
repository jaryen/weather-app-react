import React from 'react';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { WeatherIcon } from './weatherCodes';
import { formatTemp, FORECAST_DAYS, HOURS_BETWEEN_CARDS } from './weatherApi';

const tempTextStyle = {
    color: "white",
};

const cardStyle = {
    bgcolor: 'primary.main',
    boxShadow: 3,
    minWidth: 140,
};

// Shows the daily and 3-hour forecast cards for the selected location.
function GetTempData({ forecast }) {
    if (!forecast) {
        return null;
    }

    return (
        <div>
            <Typography variant="h5" component="h2" sx={{ mb: 2 }}>
                {FORECAST_DAYS}-Day Forecast
            </Typography>
            <Grid container justifyContent="space-evenly" spacing={2} sx={{ mb: 4 }}>
                {forecast.daily.map((dayCard) => (
                    <Grid item key={dayCard.date}>
                        <Card sx={cardStyle} data-testid="daily-card">
                            <CardContent>
                                <Typography style={tempTextStyle}>
                                    {dayCard.day} <br />
                                    <WeatherIcon code={dayCard.code} /> <br />
                                    {dayCard.description} <br />
                                    High: {formatTemp(dayCard.high)} <br />
                                    Low: {formatTemp(dayCard.low)}
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                ))}
            </Grid>

            <Typography variant="h5" component="h2" sx={{ mb: 2 }}>
                {HOURS_BETWEEN_CARDS}-Hour Forecast
            </Typography>
            <Grid container justifyContent="space-evenly" spacing={2}>
                {forecast.hourly.map((hourCard) => (
                    <Grid item key={hourCard.time}>
                        <Card sx={cardStyle} data-testid="hourly-card">
                            <CardContent>
                                <Typography style={tempTextStyle}>
                                    {hourCard.day} <br />
                                    Time: {hourCard.hour} <br />
                                    <WeatherIcon code={hourCard.code} isDay={hourCard.isDay} /> <br />
                                    {hourCard.description} <br />
                                    Temperature: {formatTemp(hourCard.temp)}
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                ))}
            </Grid>
        </div>
    );
}

export default GetTempData;
