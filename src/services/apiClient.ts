import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { ApiError } from '../types/api.types';

/**
 * API Client Configuration
 * Centralized Axios instance with request/response interceptors
 */

// Use /api prefix in development to go through Vite proxy (avoids CORS)
// In production, this would be the actual API URL or configured via env vars
const API_BASE_URL = '/api';

export const apiClient = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json',
    },
});

/**
 * Request Interceptor
 * Automatically adds Bearer token from localStorage
 */
apiClient.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
        const token = localStorage.getItem('ayurmedi_auth_token');

        if (token && config.headers) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

/**
 * Response Interceptor
 * Handles errors globally and auto-logout on 401
 */
apiClient.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
        const apiError: ApiError = {
            message: 'An error occurred',
            status: error.response?.status,
        };

        if (error.response) {
            const data = error.response.data as any;
            apiError.message = data?.message || data?.error || 'Server error occurred';
            apiError.code = data?.code;

            // Auto-logout on 401 Unauthorized
            if (error.response.status === 401) {
                localStorage.removeItem('ayurmedi_auth_token');
                localStorage.removeItem('ayurmedi_user_data');
                window.location.href = '/login';
            }
        } else if (error.request) {
            apiError.message = 'Network error. Please check your connection.';
        } else {
            apiError.message = error.message;
        }

        return Promise.reject(apiError);
    }
);

export default apiClient;
