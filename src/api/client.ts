import axios from "axios";
import { authStore } from "../store/authStore";

const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.DEV ? "http://localhost:8080" : "");
const loginPath = "/login";

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
});

const redirectToLogin = () => {
  if (window.location.pathname !== loginPath) {
    window.location.replace(loginPath);
  }
};

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 403) {
      authStore.clearToken();
      redirectToLogin();
    }

    return Promise.reject(error);
  },
);
