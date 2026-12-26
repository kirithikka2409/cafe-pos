
import axios from "axios";
import { logoutUser } from "../utils/auth";

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL + "/api",
});

// -------------------- REQUEST INTERCEPTOR --------------------
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// -------------------- RESPONSE INTERCEPTOR --------------------
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;

    // Login/session expired
    if (status === 401) {
      logoutUser();
      window.location.href = "/login";
      return Promise.reject(error);
    }

    return Promise.reject(error);
  }
);

export default api;
