/**
 * User Management Types
 */

import type { UserRole } from '../utils/constants';

export interface CreateUserRequest {
    full_name: string;
    email: string;
    mobile: string;
    role: UserRole;
    password: string;
    hospital_id?: string; // Optional because Hospital Admin's hospital_id is inferred from token, but Super Admin must provide it
}

export interface CreateUserResponse {
    success: boolean;
    message: string;
    data: {
        user_id: string;
        email: string;
        full_name: string;
        role: UserRole;
    };
}

export interface User {
    user_id: string;
    email: string;
    full_name: string;
    mobile: string;
    role: UserRole;
    hospital_id: string;
    created_at: string;
    status: string;
}

export interface UpdateUserRequest {
    full_name?: string;
    email?: string;
    mobile?: string;
    role?: UserRole;
    hospital_id?: string;
}

export interface UpdateUserResponse {
    success: boolean;
    message: string;
    data: User;
}

export interface DeleteUserResponse {
    success: boolean;
    message: string;
}

export interface UsersListResponse {
    success: boolean;
    data: {
        items: User[];
        lastKey?: any;
        count: number;
    };
}
