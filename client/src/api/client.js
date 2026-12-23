import axios from 'axios';

const configuredApiUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '');
const API_BASE_URL = configuredApiUrl
  ? configuredApiUrl.endsWith('/api')
    ? configuredApiUrl
    : `${configuredApiUrl}/api`
  : '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cp_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const serverMessage = error.response?.data?.message;
    const validationErrors = error.response?.data?.errors;
    const detail = Array.isArray(validationErrors) && validationErrors.length > 0
      ? `${serverMessage}: ${validationErrors.map((e) => e.message).join(', ')}`
      : serverMessage;

    const normalized = new Error(detail || error.message || 'Request failed');
    normalized.status = error.response?.status;
    normalized.code = error.response?.data?.code;
    normalized.errors = validationErrors;
    return Promise.reject(normalized);
  }
);

export default api;
