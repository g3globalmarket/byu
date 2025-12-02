import axios from "axios";
import { adminAuth } from "../utils/adminAuth";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export const adminApiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add request interceptor to include admin token
adminApiClient.interceptors.request.use(
  (config) => {
    const token = adminAuth.getToken();
    if (token) {
      // Ensure headers object exists
      config.headers = config.headers || {};
      // Set the admin token header (backend expects 'x-admin-token')
      config.headers["x-admin-token"] = String(token);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor to handle 401 (unauthorized)
adminApiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token is invalid, remove it
      adminAuth.removeToken();
      // Redirect to admin login
      window.location.href = "/admin";
    }
    return Promise.reject(error);
  }
);
