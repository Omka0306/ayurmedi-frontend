/**
 * Application Constants
 */

export const API_BASE_URL = 'https://m6y68bub70.execute-api.ap-south-1.amazonaws.com';

export const APP_NAME = 'AyurMedi';

export const USER_ROLES = {
    SUPER_ADMIN: 'super_admin',
    HOSPITAL_ADMIN: 'hospital_admin',
    DOCTOR: 'DOCTOR',
    ASSISTANT: 'ASSISTANT',
    RECEPTION: 'RECEPTION',
} as const;

export type UserRole = typeof USER_ROLES[keyof typeof USER_ROLES];

export const MEDICINE_TYPES = {
    KASHAY: 'kashay',
    TAIL: 'tail',
    CHURNA: 'churna',
    VATI: 'vati',
    AVALEHA: 'avaleha',
    ARISHTA: 'arishta',
} as const;

export const LANGUAGES = {
    ENGLISH: 'en',
    MARATHI: 'mr',
} as const;
