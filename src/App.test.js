import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { forecastResponse, geocodingResponse } from './testData';

function jsonResponse(body) {
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body) });
}

afterEach(() => {
    delete global.fetch;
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
    console.error.mockRestore();
});
