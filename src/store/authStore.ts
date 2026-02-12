import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthState, AuthUser } from '../types/auth.types';
import { storage } from '../utils/storage';
import { authService } from '../services';

/**
 * Zustand Auth Store
 * Manages authentication state with persistence to localStorage
 */

interface AuthStore extends AuthState {
    setUser: (user: AuthUser, token: string) => void;
    logout: () => void;
    initializeAuth: () => void;
}

export const useAuthStore = create<AuthStore>()(
    persist(
        (set) => ({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,

            /**
             * Set user and token after successful login
             */
            setUser: (user: AuthUser, token: string) => {
                storage.setToken(token);
                storage.setUserData(user);
                set({
                    user,
                    token,
                    isAuthenticated: true,
                    isLoading: false,
                });
            },

            /**
             * Logout user and clear state
             */
            logout: async () => {
                try {
                    await authService.logout();
                } catch (error) {
                    console.error('Logout API error:', error);
                } finally {
                    storage.clearAll();
                    set({
                        user: null,
                        token: null,
                        isAuthenticated: false,
                        isLoading: false,
                    });
                }
            },

            /**
             * Initialize auth from localStorage on app start
             */
            initializeAuth: () => {
                const token = storage.getToken();
                const user = storage.getUserData<AuthUser>();

                if (token && user) {
                    set({
                        user,
                        token,
                        isAuthenticated: true,
                        isLoading: false,
                    });
                } else {
                    set({
                        user: null,
                        token: null,
                        isAuthenticated: false,
                        isLoading: false,
                    });
                }
            },
        }),
        {
            name: 'ayurmedi-auth-storage',
            partialize: (state) => ({
                user: state.user,
                token: state.token,
                isAuthenticated: state.isAuthenticated,
            }),
        }
    )
);
