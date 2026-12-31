import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://communication-practice-system.onrender.com/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;

export function getProgress() {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  return api.get('/progress', { params: { timeZone } });
}
