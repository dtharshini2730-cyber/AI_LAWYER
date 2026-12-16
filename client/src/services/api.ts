import axios from 'axios';

export function resolveApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL?.trim();
  if (raw) {
    const cleaned = raw.replace(/\/+$/, '');
    return cleaned.endsWith('/api/v1') ? cleaned : `${cleaned}/api/v1`;
  }
  return '/api/v1';
}

const API_BASE_URL = resolveApiBaseUrl();

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (import.meta.env.PROD && !import.meta.env.VITE_API_BASE_URL?.trim()) {
    return Promise.reject(
      new Error('Backend API URL is not configured. Set VITE_API_BASE_URL in Netlify Environment Variables and redeploy.')
    );
  }
  const token = localStorage.getItem('veritax_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/register') {
        localStorage.removeItem('veritax_token');
        localStorage.removeItem('veritax_user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(err: any, fallback = 'An unexpected error occurred.'): string {
  return err?.response?.data?.message || err?.message || fallback;
}
