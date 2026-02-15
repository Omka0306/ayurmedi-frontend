import apiClient from '../services/apiClient';
import type {
    CreateUserRequest,
    CreateUserResponse,
    UsersListResponse,
    User,
    UpdateUserRequest,
    UpdateUserResponse,
    DeleteUserResponse
} from '../types/user.types';

/**
 * User API Service
 */

/**
 * Create new user
 */
export const createUser = async (data: CreateUserRequest): Promise<CreateUserResponse> => {
    const response = await apiClient.post<CreateUserResponse>('/user/create', data);
    return response.data;
};

/**
 * Get all users (SUPER_ADMIN only)
 */
export const getAllUsers = async (page = 1, limit = 10, role?: string): Promise<UsersListResponse> => {
    const params = { page, limit, role };
    const response = await apiClient.get<UsersListResponse>('/users/list', { params });
    return response.data;
};

/**
 * Get users for a specific hospital (HOSPITAL_ADMIN & SUPER_ADMIN)
 */
export const getHospitalUsers = async (hospitalId: string, page = 1, limit = 10, role?: string): Promise<UsersListResponse> => {
    const params = { page, limit, role };
    const response = await apiClient.get<UsersListResponse>(`/hospitals/${hospitalId}/users`, { params });
    return response.data;
};

/**
 * Get single user by ID
 */
export const getUserById = async (userId: string): Promise<User> => {
    const response = await apiClient.get<{ success: boolean, data: User }>(`/users/${userId}`);
    return response.data.data;
};

/**
 * Update user details
 */
export const updateUser = async (userId: string, data: UpdateUserRequest): Promise<UpdateUserResponse> => {
    const response = await apiClient.put<UpdateUserResponse>(`/users/${userId}`, data);
    return response.data;
};

/**
 * Delete (soft delete) user
 */
export const deleteUser = async (userId: string): Promise<DeleteUserResponse> => {
    const response = await apiClient.delete<DeleteUserResponse>(`/users/${userId}`);
    return response.data;
};

export const userApi = {
    createUser,
    getAllUsers,
    getHospitalUsers,
    getUserById,
    updateUser,
    deleteUser,
};

export default userApi;
