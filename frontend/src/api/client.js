import axios from 'axios';

export const TOKEN_KEY = 'ai-attendance-token';

const baseURL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

const client = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

client.interceptors.request.use(config => {
  const token = window.localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  response => response,
  error => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    if (status === 401 && !url.includes('/auth/login')) {
      window.localStorage.removeItem(TOKEN_KEY);
      if (unauthorizedHandler) {
        unauthorizedHandler('Session expired. Please sign in again.');
      } else if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  }
);

export default client;
