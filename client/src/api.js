
import axios from "axios";
import queryClient from "./queryClient";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

// =====================================================
// REQUEST
// =====================================================

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// =====================================================
// RESPONSE
// =====================================================

api.interceptors.response.use(
  async (response) => {
    const method = response.config?.method?.toLowerCase();

    const isMutation = ["post", "put", "patch", "delete"].includes(method);

    if (isMutation) {
      await queryClient.invalidateQueries();
    }

    return response;
  },

  (error) => {
    return Promise.reject(error);
  },
);

export default api;
