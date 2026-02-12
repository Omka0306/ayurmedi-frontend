import { axiosClient } from './axiosClient';
import { ApiResponse } from '../types/api.types';

/**
 * Hospital API Service
 */

export interface RegisterHospitalRequest {
    hospital_code: string;
    name: string;
    address: string;
    city: string;
    state: string;
    country: string;
    pincode: string;
    contact_number: string;
    email: string;
    admin_email: string;
    admin_password: string;
    admin_full_name: string;
}

export interface Hospital {
    hospital_id: string;
    hospital_code: string;
    name: string;
    address: string;
    city: string;
    state: string;
    country: string;
    pincode: string;
    contact_number: string;
    email: string;
    created_at: string;
    updated_at: string;
}

export const hospitalApi = {
    /**
     * Register new hospital
     * POST /hospital/register
     */
    registerHospital: async (data: RegisterHospitalRequest): Promise<Hospital> => {
        const response = await axiosClient.post<ApiResponse<{ hospital: Hospital }>>('/hospital/register', data);
        return response.data.data!.hospital;
    },
};
