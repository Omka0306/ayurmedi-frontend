import apiClient from './apiClient';
import type { HospitalRegistrationRequest, HospitalRegistrationResponse } from '../types/hospital.types';

/**
 * Hospital Management Service
 * Handles hospital registration and management operations
 */

export const hospitalService = {
    /**
     * Register a new hospital
     * Creates hospital record and admin user
     * @param data - Hospital and admin registration data
     * @returns Hospital and admin user details
     */
    register: async (
        data: HospitalRegistrationRequest
    ): Promise<HospitalRegistrationResponse> => {
        const response = await apiClient.post<HospitalRegistrationResponse>(
            '/hospital/register',
            data
        );
        return response.data;
    },
};

export default hospitalService;
