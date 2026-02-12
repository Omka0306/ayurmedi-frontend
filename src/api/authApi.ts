import { axiosClient } from './axiosClient';
import type { LoginRequest, LoginResponse } from '../types/auth.types';
import type { ApiResponse } from '../types/api.types';

/**
 * Authentication API Service
 */

export const authApi = {
    /**
     * Login user
     * POST /auth/login
     */
    login: async (credentials: LoginRequest): Promise<LoginResponse> => {
        const response = await axiosClient.post<LoginResponse>('/auth/login', credentials);
        return response.data;
    },

    /**
     * Logout user
     * POST /auth/logout
     */
    logout: async (): Promise<ApiResponse> => {
        const response = await axiosClient.post<ApiResponse>('/auth/logout');
        return response.data;
    },
};
