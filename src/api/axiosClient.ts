import axios, { AxiosError } from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL } from '../utils/constants';
import { storage } from '../utils/storage';
import type { ApiError } from '../types/api.types';

/**
 * Axios Client Configuration
 * Base HTTP client with interceptors for authentication and error handling
 */

export const axiosClient = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json',
    },
});

/**
 * Request Interceptor
 * Automatically injects Bearer token from localStorage
 */
axiosClient.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
        const token = storage.getToken();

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
axiosClient.interceptors.response.use(
    (response) => {
        return response;
    },
    (error: AxiosError) => {
        const apiError: ApiError = {
            message: 'An error occurred',
            status: error.response?.status,
        };

        if (error.response) {
            // Server responded with error
            const data = error.response.data as any;
            // Extract both message and details from API response
            apiError.message = data?.details || data?.message || data?.error || 'Server error occurred';
            apiError.code = data?.code;

            // Auto-logout on 401 Unauthorized
            if (error.response.status === 401) {
                storage.clearAll();
                window.location.href = '/login';
            }
        } else if (error.request) {
            // Request made but no response
            apiError.message = 'Network error. Please check your connection.';
        } else {
            // Error in request setup
            apiError.message = error.message;
        }

        return Promise.reject(apiError);
    }
);
