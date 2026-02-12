import apiClient from './apiClient';
import type { Medicine, CreateMedicineRequest, MedicinesByTypeResponse } from '../types/medicine.types';
import type { ApiResponse } from '../types/api.types';

/**
 * Medicine Service
 * Handles all medicine-related API operations
 */

export const medicineService = {
    /**
     * Get all medicines
     * @returns List of all medicines
     */
    listAll: async (): Promise<ApiResponse<Medicine[]>> => {
        const response = await apiClient.get<ApiResponse<Medicine[]>>('/medicines/list');
        return response.data;
    },

    /**
     * Get medicines grouped by type
     * ⭐ NEW COMPREHENSIVE API
     * Returns ALL medicines organized by medicine_type in a single call
     * @returns Medicines organized by type (kashay, tail, churna, vati, avaleha, arishta)
     */
    getByType: async (): Promise<MedicinesByTypeResponse> => {
        const response = await apiClient.get<MedicinesByTypeResponse>('/medicines/by-type');
        return response.data;
    },

    /**
     * Search medicines by name
     * @param query - Search query (Marathi or English name)
     * @returns Matching medicines
     */
    search: async (query: string): Promise<ApiResponse<Medicine[]>> => {
        const response = await apiClient.get<ApiResponse<Medicine[]>>('/medicines/search', {
            params: { query },
        });
        return response.data;
    },

    /**
     * Create a new medicine
     * @param medicine - Medicine data
     * @returns Created medicine
     */
    create: async (medicine: CreateMedicineRequest): Promise<ApiResponse<Medicine>> => {
        const response = await apiClient.post<ApiResponse<Medicine>>('/medicines/create', medicine);
        return response.data;
    },
};

export default medicineService;
