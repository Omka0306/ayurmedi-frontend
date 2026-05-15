import axios, { AxiosInstance, Method } from "axios";

const BASE_URLS = {
  auth: "/proxy/auth",
  core: "/proxy/core",
  clinical: "/proxy/clinical",
  billing: "/proxy/billing",
  reports: "/proxy/reports",
  therapy: "/proxy/therapy",
} as const;

export type ApiStack = keyof typeof BASE_URLS;

function createAxiosInstance(baseURL: string): AxiosInstance {
  const instance = axios.create({ baseURL, timeout: 30000 });

  instance.interceptors.request.use((config) => {
    if (typeof window !== "undefined") {
      // Guard: never send the literal string "undefined" / "null" that can end up
      // in localStorage when a token field is missing from the login response.
      const raw =
        localStorage.getItem("accessToken") ?? localStorage.getItem("idToken");
      const token = raw && raw !== "undefined" && raw !== "null" ? raw : null;
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      if (typeof window !== "undefined") {
        const status = error.response?.status;
        // 401 = definitively unauthenticated → clear session and go to login.
        // 403 is intentionally NOT handled here: API Gateway Lambda authorizers
        // return 403 for expired tokens, but 403 also means "wrong role / access
        // denied" at the application level. Blanket-redirecting on 403 causes an
        // instant redirect loop right after login (valid token, misconfigured
        // authorizer). Pages render their own error states for 403.
        if (status === 401) {
          localStorage.removeItem("idToken");
          localStorage.removeItem("accessToken");
          localStorage.removeItem("refreshToken");
          localStorage.removeItem("auth-storage");
          window.location.href = "/login";
        }
      }
      return Promise.reject(error);
    }
  );

  return instance;
}

const instances: Record<ApiStack, AxiosInstance> = {
  auth: createAxiosInstance(BASE_URLS.auth),
  core: createAxiosInstance(BASE_URLS.core),
  clinical: createAxiosInstance(BASE_URLS.clinical),
  billing: createAxiosInstance(BASE_URLS.billing),
  reports: createAxiosInstance(BASE_URLS.reports),
  therapy: createAxiosInstance(BASE_URLS.therapy),
};

export async function apiCall<T = unknown>(
  stack: ApiStack,
  method: Method,
  path: string,
  data?: unknown
): Promise<T> {
  const response = await instances[stack].request<T>({
    method,
    url: path,
    ...(method.toUpperCase() === "GET" ? { params: data } : { data }),
  });
  return response.data;
}

export default instances;
