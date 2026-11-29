import React from "react";
import GetWeatherData from './GetWeatherData';
import SearchCity from './SearchCity';
import GetTempData from './GetTempData';
import Box from '@mui/material/Box';
import { getForecast, reverseGeocode } from './weatherApi';

const CURRENT_LOCATION_NAME = 'Current location';

class WeatherInfo extends React.Component {
    constructor(props) {
        super(props);

        this.state = {
            // 'idle' | 'locating' | 'loading' | 'ready' | 'error'
            status: 'idle',
            error: null,
            location: null,
            forecast: null,
        };

        // Incremented on every new lookup so responses from
        // older lookups are ignored.
        this.requestId = 0;
        this.mounted = false;

        this.handleCitySelect = this.handleCitySelect.bind(this);
    }

    componentDidMount() {
        this.mounted = true;

        if (!navigator.geolocation) {
            return;
        }

        const requestId = ++this.requestId;
        this.setState({ status: 'locating' });

        navigator.geolocation.getCurrentPosition(
            (position) => {
                if (!this.isCurrentRequest(requestId)) {
                    return;
                }
                const { latitude, longitude } = position.coords;
                this.loadWeather({ name: CURRENT_LOCATION_NAME, latitude, longitude }, true);
            },
            (err) => {
                if (!this.isCurrentRequest(requestId)) {
                    return;
                }
                console.error(err);
                this.setState({ status: 'idle', error: 'Could not get your location.' });
            },
            { timeout: 10000, maximumAge: 10 * 60 * 1000 }
        );
    }

    componentWillUnmount() {
        this.mounted = false;
    }

    isCurrentRequest(requestId) {
        return this.mounted && requestId === this.requestId;
    }

    handleCitySelect(city) {
        this.loadWeather({ name: city.label, latitude: city.latitude, longitude: city.longitude }, false);
    }

    async loadWeather(location, lookUpName) {
        const requestId = ++this.requestId;
        this.setState({ status: 'loading', error: null });

        const namePromise = lookUpName
            ? reverseGeocode(location.latitude, location.longitude).catch((err) => {
                console.error(err);
                return null;
            })
            : Promise.resolve(location.name);

        try {
            const [forecast, name] = await Promise.all([
                getForecast(location.latitude, location.longitude),
                namePromise,
            ]);

            if (!this.isCurrentRequest(requestId)) {
                return;
            }

            this.setState({
                status: 'ready',
                location: { ...location, name: name || location.name },
                forecast,
            });
        } catch (err) {
            if (!this.isCurrentRequest(requestId)) {
                return;
            }
            console.error(err);
            this.setState({
                status: 'error',
                error: `Could not load the weather for ${location.name}. ${err.message}`,
                forecast: null,
            });
        }
    }

    render() {
        const { status, error, location, forecast } = this.state;

        return (
            <div id="weatherInfoDiv">
                <Box
                    sx={{
                        mb: 3,
                        p: 5,
                        borderRadius: 2,
                        bgcolor: 'rgba(167, 192, 205, 0.5)',
                    }}
                >
                    <SearchCity onCitySelect={this.handleCitySelect} />
                    <GetWeatherData
                        status={status}
                        error={error}
                        location={location}
                        forecast={forecast}
                    />
                </Box>
                <GetTempData forecast={status === 'ready' ? forecast : null} />
            </div>
        );
    }
}

export default WeatherInfo;
