/**
 * Location Data Types
 * For Country/State/City dropdowns
 */

export interface Country {
    name: string;
    iso2?: string;
    iso3?: string;
}

export interface State {
    name: string;
}

export interface City {
    name: string;
}

/**
 * API Response Types
 */
export interface CountriesResponse {
    error: boolean;
    msg: string;
    data: Array<{
        country: string;
        iso2: string;
        iso3: string;
        cities: string[];
    }>;
}

export interface StatesResponse {
    error: boolean;
    msg: string;
    data: {
        name: string;
        iso3: string;
        states: (string | { name: string; state_code?: string })[];
    };
}

export interface CitiesResponse {
    error: boolean;
    msg: string;
    data: (string | { name: string })[];
}
