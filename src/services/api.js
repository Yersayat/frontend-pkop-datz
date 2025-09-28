import axios from "axios";
import { useAuth } from "../composables/useAuth";

export const BASE_URL = import.meta.env.VITE_API_BASE_URL;

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000
});

api.interceptors.request.use((config) => {
  const { user } = useAuth();
  if (user.value?.token) {
    config.headers.Authorization = `Bearer ${user.value.token}`;
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error) => {
    // Нормализация ошибок: достаём message, добавляем статус и тело
    const status = error?.response?.status;
    const data = error?.response?.data;

    let message = error?.message || "Network error";

    if (data) {
      // Популярные варианты структур
      if (typeof data === "string") {
        message = data;
      } else if (typeof data?.message === "string") {
        message = data.message;
      } else if (typeof data?.error?.message === "string") {
        // ваш пример: { error: { code, message, details } }
        message = data.error.message;
      }
    }

    const err = new Error(message);
    err.status = status;
    err.data = data;
    return Promise.reject(err);
  }
);

export default api;
