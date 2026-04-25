import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    } else {
      config.headers["Content-Type"] = "application/json";
    }

    // Token is added by the store when logging in
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    const requestUrl = error.config?.url || "";
    const isAuthRequest =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/register");
    const hasStoredSession = Boolean(
      localStorage.getItem("exam-prediction-storage"),
    );

    if (error.response?.status === 401 && !isAuthRequest && hasStoredSession) {
      localStorage.removeItem("exam-prediction-storage");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

export default api;
