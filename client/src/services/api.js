import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const FILES_URL = API_URL.replace(/\/api\/?$/, '');

/** Product images are either full URLs or server paths such as /uploads/abc.jpg */
export const imgUrl = (p) => (!p ? '' : /^(https?:|data:|blob:)/.test(p) ? p : `${FILES_URL}${p}`);
export const getErr = (e) => e?.response?.data?.message || (e?.code === 'ERR_NETWORK' ? `Cannot reach the server at ${API_URL}. Is the backend running (npm run dev in the server folder)?` : e?.message) || 'Something went wrong';
export const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const api = axios.create({ baseURL: API_URL, timeout: 20000 });

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('kv_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (e) => {
    if (e.response?.status === 401 && localStorage.getItem('kv_token')) {
      localStorage.removeItem('kv_token');
      window.dispatchEvent(new Event('kv:logout'));
    }
    return Promise.reject(e);
  }
);

export default api;
