import axios from "axios";
import { currentRegion } from "../lib/region";

export const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000";

export const AUTH_EXPIRED_EVENT = "auth:expired";

const api = axios.create({
  baseURL: API_URL,
  // a cold server fetches 100 games from Steam before its first reply
  timeout: 20000,
  withCredentials: true,
  // Steam prices differ per country
  params: { cc: currentRegion.code },
});

api.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem("token");

    if (token) {
      config.headers.Authorization =
        `Bearer ${token}`;
    }

    return config;
  }
);

let refreshing: Promise<void> | null = null;

// parallel 401s share one refresh call
const refreshToken = () =>
  (refreshing ??= axios
    .post(`${API_URL}/api/auth/refresh`, null, {
      timeout: 20000,
      withCredentials: true,
    })
    .then((res) => {
      // the user may have logged out while this was in flight
      if (localStorage.getItem("token")) {
        localStorage.setItem("token", res.data.token);
      }
    })
    .finally(() => {
      refreshing = null;
    }));

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;

    if (
      error.response?.status !== 401 ||
      !config ||
      config.retried ||
      !localStorage.getItem("token")
    ) {
      return Promise.reject(error);
    }

    try {
      await refreshToken();
    } catch (refreshError) {
      // only a rejected session logs the user out, not a network failure
      if (
        axios.isAxiosError(refreshError) &&
        refreshError.response?.status === 401
      ) {
        window.dispatchEvent(
          new Event(AUTH_EXPIRED_EVENT)
        );
      }

      return Promise.reject(error);
    }

    return api({ ...config, retried: true });
  }
);

export const getErrorMessage = (
  error: unknown,
  fallback: string
): string =>
  (axios.isAxiosError(error) &&
    error.response?.data?.message) ||
  fallback;

export default api;
