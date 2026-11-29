import React from "react";
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import CircularProgress from '@mui/material/CircularProgress';
import { searchCities } from './weatherApi';

const SEARCH_DELAY_MS = 300;

class SearchCity extends React.Component {
    constructor(props) {
        super(props);

        this.state = {
            places: [],
            inputValue: '',
            loading: false,
            searchError: null,
        };

        this.searchTimeout = null;
        this.abortController = null;

        this.handleInputChange = this.handleInputChange.bind(this);
        this.handleSelect = this.handleSelect.bind(this);
    }

    componentWillUnmount() {
        clearTimeout(this.searchTimeout);
        if (this.abortController) {
            this.abortController.abort();
        }
    }

    handleInputChange(event, value, reason) {
        this.setState({ inputValue: value });

        // Selecting an option also changes the input text; don't search again.
        if (reason === 'reset') {
            return;
        }

        clearTimeout(this.searchTimeout);
        if (this.abortController) {
            this.abortController.abort();
            this.abortController = null;
        }

        if (value.trim().length < 2) {
            this.setState({ places: [], loading: false, searchError: null });
            return;
        }

        this.setState({ loading: true, searchError: null });
        this.searchTimeout = setTimeout(() => this.fetchPlaces(value), SEARCH_DELAY_MS);
    }

    async fetchPlaces(value) {
        const controller = new AbortController();
        this.abortController = controller;

        try {
            const places = await searchCities(value, controller.signal);
            if (!controller.signal.aborted) {
                this.setState({ places, loading: false });
            }
        } catch (err) {
            if (!controller.signal.aborted) {
                console.error(err);
                this.setState({ places: [], loading: false, searchError: 'City search failed. Please try again.' });
            }
        }
    }

    handleSelect(event, value) {
        if (value) {
            this.props.onCitySelect(value);
        }
    }

    getNoOptionsText() {
        if (this.state.searchError) {
            return this.state.searchError;
        }
        if (this.state.inputValue.trim().length < 2) {
            return 'Type at least 2 characters';
        }
        return 'No cities found';
    }

    render() {
        return (
            <Autocomplete
                id="citysearch-autocomplete"
                options={this.state.places}
                getOptionLabel={(option) => option.label}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                filterOptions={(options) => options}
                renderOption={(props, option) => (
                    <li {...props} key={option.id}>{option.label}</li>
                )}
                renderInput={(params) => (
                    <TextField
                        {...params}
                        label="City Name"
                        InputProps={{
                            ...params.InputProps,
                            endAdornment: (
                                <>
                                    {this.state.loading ? <CircularProgress color="inherit" size={20} /> : null}
                                    {params.InputProps.endAdornment}
                                </>
                            ),
                        }}
                    />
                )}
                inputValue={this.state.inputValue}
                onInputChange={this.handleInputChange}
                onChange={this.handleSelect}
                loading={this.state.loading}
                loadingText="Searching..."
                noOptionsText={this.getNoOptionsText()}
                autoHighlight
                blurOnSelect
            />
        );
    }
}

export default SearchCity;
