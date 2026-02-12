import { axiosClient } from './axiosClient';
import { Medicine, MedicinesByType, CreateMedicineRequest } from '../types/medicine.types';
import { ApiResponse } from '../types/api.types';

/**
 * Medicine API Service
 */

export const medicineApi = {
    /**
     * Get all medicines
     * GET /medicines/list
     */
    getAllMedicines: async (): Promise<Medicine[]> => {
        const response = await axiosClient.get<ApiResponse<{ medicines: Medicine[] }>>('/medicines/list');
        return response.data.data?.medicines || [];
    },

    /**
     * Get medicines grouped by type
     * GET /medicines/by-type
     */
    getMedicinesByType: async (): Promise<MedicinesByType> => {
        const response = await axiosClient.get<ApiResponse<{ medicines_by_type: MedicinesByType }>>('/medicines/by-type');
        return response.data.data?.medicines_by_type || {
            kashay: [],
            tail: [],
            churna: [],
            vati: [],
            avaleha: [],
            arishta: [],
        };
    },

    /**
     * Search medicines
     * GET /medicines/search?query=
     */
    searchMedicines: async (query: string): Promise<Medicine[]> => {
        const response = await axiosClient.get<ApiResponse<{ medicines: Medicine[] }>>(
            `/medicines/search?query=${encodeURIComponent(query)}`
        );
        return response.data.data?.medicines || [];
    },

    /**
     * Create new medicine
     * POST /medicines/create
     */
    createMedicine: async (data: CreateMedicineRequest): Promise<Medicine> => {
        const response = await axiosClient.post<ApiResponse<{ medicine: Medicine }>>('/medicines/create', data);
        return response.data.data!.medicine;
    },
};
