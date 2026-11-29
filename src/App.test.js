import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { forecastResponse, geocodingResponse } from './testData';

function jsonResponse(body) {
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body) });
}

// Typing, debounced searches and rendering 45 forecast cards can be slow on a cold Jest cache.
jest.setTimeout(15000);

afterEach(() => {
    delete global.fetch;
    jest.restoreAllMocks();
});

test('prompts for a city when location is unavailable', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Weather App' })).toBeInTheDocument();
    expect(screen.getByText(/search for a city/i)).toBeInTheDocument();
});

test('shows the forecast for a searched city', async () => {
    global.fetch = jest.fn((url) =>
        jsonResponse(url.includes('geocoding-api') ? geocodingResponse : forecastResponse)
    );

    render(<App />);
    userEvent.type(screen.getByLabelText('City Name'), 'Detroit');

    userEvent.click(await screen.findByText('Detroit, Maine, United States'));

    expect(await screen.findByRole('heading', { name: 'Detroit, Maine, United States' })).toBeInTheDocument();
    expect(screen.getByText('41°F')).toBeInTheDocument();
    expect(screen.getByText('Overcast')).toBeInTheDocument();
    expect(screen.getAllByTestId('daily-card')).toHaveLength(5);
    expect(screen.getAllByTestId('hourly-card')).toHaveLength(40);

    const forecastUrl = global.fetch.mock.calls.map((call) => call[0]).find((url) => url.includes('/v1/forecast'));
    expect(forecastUrl).toContain('latitude=44.79257&longitude=-69.29671');
});

test('shows an error when the forecast cannot be loaded', async () => {
    global.fetch = jest.fn((url) =>
        url.includes('geocoding-api')
            ? jsonResponse(geocodingResponse)
            : Promise.resolve({ ok: false, status: 500, json: () => Promise.reject(new Error('bad json')) })
    );
    jest.spyOn(console, 'error').mockImplementation(() => {});

    render(<App />);
    userEvent.type(screen.getByLabelText('City Name'), 'Detroit');
    userEvent.click(await screen.findByText('Detroit, Michigan, United States'));

    await waitFor(() =>
        expect(screen.getByRole('alert')).toHaveTextContent('Could not load the weather for Detroit, Michigan, United States.')
    );
    expect(screen.queryAllByTestId('hourly-card')).toHaveLength(0);
});

test('switching cities does not log Autocomplete warnings', async () => {
    const seattleResponse = {
        results: [{ id: 5809844, name: 'Seattle', latitude: 47.60621, longitude: -122.33207, country: 'United States', admin1: 'Washington' }],
    };
    global.fetch = jest.fn((url) => {
        if (url.includes('geocoding-api')) {
            return jsonResponse(url.includes('name=Seattle') ? seattleResponse : geocodingResponse);
        }
        return jsonResponse(forecastResponse);
    });
    const consoleError = jest.spyOn(console, 'error');
    const consoleWarn = jest.spyOn(console, 'warn');

    render(<App />);
    const input = screen.getByLabelText('City Name');
    userEvent.type(input, 'Detroit');
    userEvent.click(await screen.findByText('Detroit, Michigan, United States'));
    expect(await screen.findByRole('heading', { name: 'Detroit, Michigan, United States' })).toBeInTheDocument();

    // Replace the text without emptying the field first (emptying it clears the selection).
    userEvent.type(input, '{selectall}Seattle');
    userEvent.click(await screen.findByText('Seattle, Washington, United States'));

    expect(await screen.findByRole('heading', { name: 'Seattle, Washington, United States' })).toBeInTheDocument();
    expect(screen.queryByText('Detroit, Michigan, United States')).not.toBeInTheDocument();
    expect(consoleError).not.toHaveBeenCalled();
    expect(consoleWarn).not.toHaveBeenCalled();
});
