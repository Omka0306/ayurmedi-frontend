import type { UserRole } from '../utils/constants';

/**
 * Authentication Types
 */

export interface LoginRequest {
    email: string;
    password: string;
}

export interface LoginResponse {
    success: boolean;
    data: {
        accessToken: string;
        idToken: string;
        refreshToken: string;
        expiresIn: number;
        tokenType: string;
    };
}

export interface AuthUser {
    user_id: string;
    email: string;
    full_name: string;
    role: UserRole;
    hospital_id?: string;
    hospital_name?: string;
}

export interface AuthState {
    user: AuthUser | null;
    token: string | null;
    isAuthenticated: boolean;
    isLoading: boolean;
}
