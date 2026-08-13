import axios from "axios";
import queryClient from "./queryClient";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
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

    // These requests modify the database
    const isMutation = ["post", "put", "patch", "delete"].includes(method);

    if (isMutation) {
      // Refresh ALL React Query data
      await queryClient.invalidateQueries();
    }

    return response;
  },

  (error) => {
    return Promise.reject(error);
  },
);

export default api;
