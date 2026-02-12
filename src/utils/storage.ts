/**
 * Local Storage Helper
 * Provides type-safe localStorage operations
 */

const STORAGE_KEYS = {
    AUTH_TOKEN: 'ayurmedi_auth_token',
    USER_DATA: 'ayurmedi_user_data',
    SELECTED_BRANCH: 'ayurmedi_selected_branch',
} as const;

export const storage = {
    // Auth Token
    getToken: (): string | null => {
        return localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    },

    setToken: (token: string): void => {
        localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
    },

    removeToken: (): void => {
        localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    },

    // User Data
    getUserData: <T>(): T | null => {
        const data = localStorage.getItem(STORAGE_KEYS.USER_DATA);
        if (!data || data === 'undefined' || data === 'null') {
            return null;
        }
        try {
            return JSON.parse(data);
        } catch (error) {
            console.error('Failed to parse user data from localStorage:', error);
            localStorage.removeItem(STORAGE_KEYS.USER_DATA);
            return null;
        }
    },

    setUserData: <T>(data: T): void => {
        localStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(data));
    },

    removeUserData: (): void => {
        localStorage.removeItem(STORAGE_KEYS.USER_DATA);
    },

    // Branch Selection
    getSelectedBranch: (): string | null => {
        return localStorage.getItem(STORAGE_KEYS.SELECTED_BRANCH);
    },

    setSelectedBranch: (branchId: string): void => {
        localStorage.setItem(STORAGE_KEYS.SELECTED_BRANCH, branchId);
    },

    // Clear all
    clearAll: (): void => {
        Object.values(STORAGE_KEYS).forEach(key => {
            localStorage.removeItem(key);
        });
    },
};
