import type { UserRole } from './constants';

/**
 * Role-Based Access Control Utilities
 */

/**
 * Check if a user role has access to a specific feature/route
 * @param userRole - Current user's role
 * @param allowedRoles - Array of roles allowed to access the feature
 * @returns true if user has access, false otherwise
 */
export const hasAccess = (
    userRole: UserRole | undefined,
    allowedRoles: UserRole[]
): boolean => {
    if (!userRole) return false;
    return allowedRoles.includes(userRole);
};

/**
 * Check if user is a Super Admin
 */
export const isSuperAdmin = (userRole: UserRole | undefined): boolean => {
    return userRole === 'super_admin';
};

/**
 * Check if user is a Hospital Admin
 */
export const isHospitalAdmin = (userRole: UserRole | undefined): boolean => {
    return userRole === 'hospital_admin';
};

/**
 * Check if user is a Doctor
 */
export const isDoctor = (userRole: UserRole | undefined): boolean => {
    return userRole === 'DOCTOR';
};

/**
 * Check if user is a Reception
 */
export const isReception = (userRole: UserRole | undefined): boolean => {
    return userRole === 'RECEPTION';
};

/**
 * Check if user is an Assistant Doctor
 */
export const isAssistantDoctor = (userRole: UserRole | undefined): boolean => {
    return userRole === 'ASSISTANT';
};
