import { axiosClient } from './axiosClient';
import {
    DropdownCategory,
    DropdownOption,
    DropdownWithOptions,
    CreateDropdownCategoryRequest,
    CreateDropdownOptionRequest,
} from '../types/dropdown.types';
import { ApiResponse } from '../types/api.types';

/**
 * Dropdown API Service
 */

export const dropdownApi = {
    /**
     * Get all dropdown categories
     * GET /dropdowns/list?lang=
     */
    getAllDropdowns: async (lang: 'en' | 'mr' = 'en'): Promise<DropdownCategory[]> => {
        const response = await axiosClient.get<ApiResponse<{ dropdowns: DropdownCategory[] }>>(
            `/dropdowns/list?lang=${lang}`
        );
        return response.data.data?.dropdowns || [];
    },

    /**
     * Get all dropdowns with options in single call
     * GET /dropdowns/all-with-options?lang=
     */
    getAllDropdownsWithOptions: async (lang: 'en' | 'mr' = 'en'): Promise<DropdownWithOptions[]> => {
        const response = await axiosClient.get<ApiResponse<{ dropdowns: DropdownWithOptions[] }>>(
            `/dropdowns/all-with-options?lang=${lang}`
        );
        return response.data.data?.dropdowns || [];
    },

    /**
     * Get options for specific dropdown
     * GET /dropdowns/{code}/options?lang=
     */
    getDropdownOptions: async (dropdownCode: string, lang: 'en' | 'mr' = 'en'): Promise<DropdownOption[]> => {
        const response = await axiosClient.get<ApiResponse<{ options: DropdownOption[] }>>(
            `/dropdowns/${dropdownCode}/options?lang=${lang}`
        );
        return response.data.data?.options || [];
    },

    /**
     * Create new dropdown category
     * POST /dropdowns/category/create
     */
    createDropdownCategory: async (data: CreateDropdownCategoryRequest): Promise<DropdownCategory> => {
        const response = await axiosClient.post<ApiResponse<{ dropdown: DropdownCategory }>>(
            '/dropdowns/category/create',
            data
        );
        return response.data.data!.dropdown;
    },

    /**
     * Create dropdown option
     * POST /dropdowns/option/create
     */
    createDropdownOption: async (data: CreateDropdownOptionRequest): Promise<DropdownOption> => {
        const response = await axiosClient.post<ApiResponse<{ option: DropdownOption }>>(
            '/dropdowns/option/create',
            data
        );
        return response.data.data!.option;
    },
};
