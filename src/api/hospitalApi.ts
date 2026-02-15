import { axiosClient } from './axiosClient';
import type {
    HospitalRegistrationRequest,
    HospitalRegistrationResponse,
    HospitalsListResponse,
    HospitalUpdateRequest,
    HospitalUpdateResponse,
    HospitalDeleteResponse,
    Hospital,
} from '../types/hospital.types';

/**
 * Hospital API Service
 */

export const hospitalApi = {
    /**
     * Register new hospital
     * POST /hospital/register
     */
    registerHospital: async (
        data: HospitalRegistrationRequest
    ): Promise<HospitalRegistrationResponse> => {
        const response = await axiosClient.post<HospitalRegistrationResponse>(
            '/hospital/register',
            data
        );
        return response.data;
    },

    /**
     * Get all hospitals with pagination
     * GET /hospitals/list
     */
    getHospitals: async (limit = 50, lastKey?: string): Promise<HospitalsListResponse> => {
        const params = new URLSearchParams();
        params.append('limit', limit.toString());
        if (lastKey) params.append('lastKey', lastKey);

        const response = await axiosClient.get<HospitalsListResponse>(
            `/hospitals/list?${params.toString()}`
        );
        return response.data;
    },

    /**
     * Get hospital by ID
     * GET /hospitals/{id}
     */
    getHospitalById: async (hospitalId: string): Promise<Hospital> => {
        const response = await axiosClient.get<{ success: boolean; data: Hospital }>(
            `/hospitals/${hospitalId}`
        );
        return response.data.data;
    },

    /**
     * Update hospital
     * PUT /hospitals/{hospital_id}
     */
    updateHospital: async (
        hospitalId: string,
        data: HospitalUpdateRequest
    ): Promise<HospitalUpdateResponse> => {
        const response = await axiosClient.put<HospitalUpdateResponse>(
            `/hospitals/${hospitalId}`,
            data
        );
        return response.data;
    },

    /**
     * Delete hospital (soft delete - sets status to INACTIVE)
     * DELETE /hospitals/{hospital_id}
     */
    deleteHospital: async (hospitalId: string): Promise<HospitalDeleteResponse> => {
        const response = await axiosClient.delete<HospitalDeleteResponse>(
            `/hospitals/${hospitalId}`
        );
        return response.data;
    },
};

