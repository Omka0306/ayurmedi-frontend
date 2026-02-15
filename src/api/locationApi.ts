import axios from 'axios';
import type {
    Country,
    State,
    City,
    CountriesResponse,
    StatesResponse,
    CitiesResponse,
} from '../types/location.types';

/**
 * Location API Service
 * Uses free public API for country/state/city data
 */

const LOCATION_API_BASE = 'https://countriesnow.space/api/v0.1/countries';

/**
 * Fetch all countries
 */
export const fetchCountries = async (): Promise<Country[]> => {
    try {
        const response = await axios.get<CountriesResponse>(`${LOCATION_API_BASE}`);
        if (response.data.error) {
            throw new Error(response.data.msg);
        }
        // Map the response to use 'name' field from 'country' field
        return response.data.data.map(country => ({
            name: country.country,
            iso2: country.iso2,
            iso3: country.iso3
        }));
    } catch (error) {
        console.error('Error fetching countries:', error);
        throw error;
    }
};

/**
 * Fetch states for a specific country
 */
export const fetchStates = async (countryName: string): Promise<State[]> => {
    try {
        const response = await axios.post<StatesResponse>(`${LOCATION_API_BASE}/states`, {
            country: countryName
        });
        if (response.data.error) {
            throw new Error(response.data.msg);
        }
        // Handle both string[] and object[] responses
        const states = response.data.data.states;
        return states.map((state): State => {
            if (typeof state === 'string') {
                return { name: state };
            }
            // If it's an object with name property
            return { name: state.name };
        });
    } catch (error) {
        console.error('Error fetching states:', error);
        throw error;
    }
};

/**
 * Fetch cities for a specific state in a country
 */
export const fetchCities = async (countryName: string, stateName: string): Promise<City[]> => {
    try {
        const response = await axios.post<CitiesResponse>(`${LOCATION_API_BASE}/state/cities`, {
            country: countryName,
            state: stateName
        });
        if (response.data.error) {
            throw new Error(response.data.msg);
        }
        // Handle both string[] and object[] responses
        const cities = response.data.data;
        return cities.map((city): City => {
            if (typeof city === 'string') {
                return { name: city };
            }
            // If it's an object with name property
            return { name: city.name };
        });
    } catch (error) {
        console.error('Error fetching cities:', error);
        throw error;
    }
};

export const locationApi = {
    fetchCountries,
    fetchStates,
    fetchCities
};

export default locationApi;
