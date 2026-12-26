// ================== api/axiosClient.js ==================
import axios from 'axios';
import { translateMessage, getLang } from '../context/LanguageContext';
import { getStoredItem, removeStoredItem } from '../utils/safeStorage';
import { getSessionExpiredRedirect } from '../utils/sessionExpiry';

const getBaseUrl = () => {
  // Published container serves both React and Express from one origin.
  // Keep localhost only as the server-side/local-development fallback.
  const envUrl = import.meta.env.VITE_API_URL || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5000');
  
  // ১. ইউআরএল এর শেষ থেকে স্ল্যাশ (/) এবং /api ট্রিম করা
  const cleanUrl = envUrl.replace(/\/+$/, '').replace(/\/api$/, '');
  
  // ২. শুধুমাত্র একটি পরিচ্ছন্ন /api যুক্ত করে baseURL দেওয়া
  return `${cleanUrl}/api`;
};

const axiosClient = axios.create({
  baseURL: getBaseUrl(),
});

axiosClient.interceptors.request.use((config) => {
  const token = getStoredItem('token');
  if (token && token !== 'undefined') {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // এক্সপোর্ট (Excel/PDF) যেন নির্বাচিত ভাষায় তৈরি হয়, তাই GET রিকোয়েস্টে বর্তমান ভাষা পাঠানো হয়
  if (!config.method || config.method.toLowerCase() === 'get') {
    config.params = { lang: getLang(), ...(config.params || {}) };
  }
  return config;
});

// 💳 সাবস্ক্রিপশন না থাকলে/মেয়াদ শেষ হলে ব্যাকএন্ড 402 দেয় — শিক্ষককে সাবস্ক্রিপশন পেজে পাঠানো হয়
axiosClient.interceptors.response.use(
  (res) => {
    // ব্যাকএন্ডের বাংলা মেসেজ বর্তমান ভাষায় (English নির্বাচিত থাকলে ইংরেজিতে) দেখানো হয়
    if (res.data && typeof res.data.message === 'string') res.data.message = translateMessage(res.data.message);
    return res;
  },
  async (error) => {
    let d = error.response?.data;
    // Axios returns non-2xx JSON bodies as Blob when the request expects ZIP/PDF.
    // Decode structured errors (such as subscription 402) before handling them.
    if (typeof Blob !== 'undefined' && d instanceof Blob) {
      try {
        d = JSON.parse(await d.text());
        error.response.data = d;
      } catch { /* Keep non-JSON error bodies unchanged. */ }
    }
    const sessionExpired = error.response?.status === 401 && d?.message === 'টোকেনের মেয়াদ শেষ অথবা অবৈধ';
    if (d && typeof d.message === 'string') d.message = translateMessage(d.message);
    if (sessionExpired && typeof window !== 'undefined') {
      const redirect = getSessionExpiredRedirect(window.location.pathname, window.location.search);
      if (redirect) {
        removeStoredItem('token');
        removeStoredItem('user');
        window.location.replace(redirect);
      }
    }
    if (error.response?.status === 402 && d?.code === 'SUBSCRIPTION_REQUIRED') {
      if (!window.location.pathname.startsWith('/teacher/subscribe')) {
        window.location.assign('/teacher/subscribe');
      }
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
