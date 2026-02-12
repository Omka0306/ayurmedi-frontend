import apiClient from './apiClient';
import type { LoginRequest, LoginResponse } from '../types/auth.types';
import type { ApiResponse } from '../types/api.types';

/**
 * Authentication Service
 * Handles user authentication operations
 */

export const authService = {
    /**
     * Login user
     * @param credentials - User email and password
     * @returns Login response with access token and user data
     */
    login: async (credentials: LoginRequest): Promise<LoginResponse> => {
        const response = await apiClient.post<LoginResponse>('/auth/login', credentials);
        return response.data;
    },

    /**
     * Logout user
     * @returns API response
     */
    logout: async (): Promise<ApiResponse> => {
        const response = await apiClient.post<ApiResponse>('/auth/logout');
        return response.data;
    },
};

export default authService;
