import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type Role =
  | "SUPER_ADMIN"
  | "HOSPITAL_ADMIN"
  | "DOCTOR"
  | "ASSISTANT_DOCTOR"
  | "RECEPTIONIST";

export interface AuthUser {
  userId: string;
  hospitalId: string;
  branchId?: string;
  role: Role;
  email: string;
  name: string;
}

interface AuthState {
  _hasHydrated: boolean;
  idToken: string | null;       // used as Bearer token for all API calls
  accessToken: string | null;   // kept for Cognito UserPool operations
  refreshToken: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
}

interface AuthActions {
  login: (data: {
    idToken: string;
    accessToken: string;
    refreshToken: string;
    user: AuthUser;
  }) => void;
  logout: () => void;
  setTokens: (idToken: string, accessToken: string, refreshToken: string) => void;
  setHasHydrated: (val: boolean) => void;
}

const initialState: AuthState = {
  _hasHydrated: false,
  idToken: null,
  accessToken: null,
  refreshToken: null,
  user: null,
  isAuthenticated: false,
};

export const useAuthStore = create<AuthState & AuthActions>()(
  persist(
    (set) => ({
      ...initialState,

      login: ({ idToken, accessToken, refreshToken, user }) => {
        if (typeof window !== "undefined") {
          // Only write truthy values — prevents the string "undefined" being stored
          // when a token field is absent from the API response.
          if (idToken) localStorage.setItem("idToken", idToken);
          if (accessToken) localStorage.setItem("accessToken", accessToken);
          if (refreshToken) localStorage.setItem("refreshToken", refreshToken);
        }
        set({
          idToken: idToken || null,
          accessToken: accessToken || null,
          refreshToken: refreshToken || null,
          user,
          isAuthenticated: true,
        });
      },

      logout: () => {
        if (typeof window !== "undefined") {
          localStorage.removeItem("idToken");
          localStorage.removeItem("accessToken");
          localStorage.removeItem("refreshToken");
        }
        set({ ...initialState, _hasHydrated: true });
      },

      setTokens: (idToken, accessToken, refreshToken) => {
        if (typeof window !== "undefined") {
          localStorage.setItem("idToken", idToken);
          localStorage.setItem("accessToken", accessToken);
          localStorage.setItem("refreshToken", refreshToken);
        }
        set({ idToken, accessToken, refreshToken });
      },

      setHasHydrated: (val) => set({ _hasHydrated: val }),
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() =>
        typeof window !== "undefined" ? localStorage : sessionStorage
      ),
      partialize: (state) => ({
        idToken: state.idToken,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        // _hasHydrated intentionally excluded — always recomputed on mount
      }),
      onRehydrateStorage: () => (state) => {
        if (state) state.setHasHydrated(true);
      },
    }
  )
);
