/**
 * Generic API Response Types
 */

export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    message?: string;
    error?: string;
}

export interface ApiError {
    message: string;
    code?: string;
    status?: number;
}
