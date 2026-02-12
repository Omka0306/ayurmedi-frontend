import apiClient from './apiClient';
import type {
    Dropdown,
    DropdownOption,
    CreateDropdownCategoryRequest,
    CreateDropdownOptionRequest,
    AllDropdownsWithOptionsResponse,
} from '../types/dropdown.types';
import type { ApiResponse } from '../types/api.types';

/**
 * Dropdown Service
 * Handles all dropdown-related API operations
 */

export const dropdownService = {
    /**
     * List all dropdown categories
     * @param lang - Language code ('en' or 'mr')
     * @returns List of dropdown categories
     */
    listCategories: async (lang: 'en' | 'mr' = 'en'): Promise<ApiResponse<Dropdown[]>> => {
        const response = await apiClient.get<ApiResponse<Dropdown[]>>('/dropdowns/list', {
            params: { lang },
        });
        return response.data;
    },

    /**
     * Get all dropdowns with their options
     * ⭐ NEW COMPREHENSIVE API
     * Returns ALL dropdown categories WITH their options in a SINGLE call
     * No need for multiple requests - get everything at once
     * @param lang - Language code ('en' or 'mr')
     * @returns All dropdowns with options
     */
    getAllWithOptions: async (lang: 'en' | 'mr' = 'en'): Promise<AllDropdownsWithOptionsResponse> => {
        const response = await apiClient.get<AllDropdownsWithOptionsResponse>(
            '/dropdowns/all-with-options',
            {
                params: { lang },
            }
        );
        return response.data;
    },

    /**
     * Get options for a specific dropdown category
     * @param dropdownCode - Dropdown category code (e.g., 'purvrut', 'samprati', etc.)
     * @param lang - Language code ('en' or 'mr')
     * @returns Options for the specified category
     */
    getOptions: async (
        dropdownCode: string,
        lang: 'en' | 'mr' = 'en'
    ): Promise<ApiResponse<DropdownOption[]>> => {
        const response = await apiClient.get<ApiResponse<DropdownOption[]>>(
            `/dropdowns/${dropdownCode}/options`,
            {
                params: { lang },
            }
        );
        return response.data;
    },

    /**
     * Create a new dropdown category
     * ⭐ NEW API
     * @param category - Category data
     * @returns Created category
     */
    createCategory: async (
        category: CreateDropdownCategoryRequest
    ): Promise<ApiResponse<Dropdown>> => {
        const response = await apiClient.post<ApiResponse<Dropdown>>(
            '/dropdowns/category/create',
            category
        );
        return response.data;
    },

    /**
     * Create a new dropdown option
     * ⭐ NEW API
     * IMPORTANT: You need dropdown_id (not dropdown_code)
     * To get dropdown_id: Call listCategories() and find your category
     * @param option - Option data including dropdown_id
     * @returns Created option
     */
    createOption: async (
        option: CreateDropdownOptionRequest
    ): Promise<ApiResponse<DropdownOption>> => {
        const response = await apiClient.post<ApiResponse<DropdownOption>>(
            '/dropdowns/option/create',
            option
        );
        return response.data;
    },
};

export default dropdownService;
