import axios from "axios";

// Empty in development (Vite proxies /api) or when the API shares the origin.
export const API_ORIGIN = (import.meta.env.VITE_BACKEND_URL || "").replace(/\/$/, "");
export const API_URL = `${API_ORIGIN}/api`;

export const getToken = () => {
  try {
    return localStorage.getItem("cbk_token");
  } catch {
    return null;
  }
};

export const authHeaders = () => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// A random id that keeps a guest's box and orders on this device.
export function getGuestId() {
  try {
    let id = localStorage.getItem("cbk_guest");
    if (!id) {
      id = `guest_${crypto.randomUUID ? crypto.randomUUID().replace(/-/g, "") : Math.random().toString(36).slice(2) + Date.now().toString(36)}`;
      localStorage.setItem("cbk_guest", id);
    }
    return id;
  } catch {
    return "guest_session_fallback";
  }
}

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  Object.assign(config.headers, authHeaders());
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      window.dispatchEvent(new Event("auth:expired"));
    }
    return Promise.reject(error);
  }
);

export const errorMessage = (error, fallback = "Something went wrong. Please try again.") =>
  error?.response?.data?.message || (error?.message === "Network Error" ? "Can't reach the bakery right now. Check your connection." : fallback);

export const errorPayload = (error, fallback) => ({ message: errorMessage(error, fallback), status: error?.response?.status });

// Uploaded files may live on the API origin (local uploads) or a CDN.
export const assetUrl = (url) => (url && url.startsWith("/uploads/") ? `${API_ORIGIN}${url}` : url);

export async function uploadImage(file, { folder = "reference", admin = false } = {}) {
  const form = new FormData();
  form.append("image", file);
  const { data } = await api.post(admin ? `/uploads/admin?folder=${folder}` : `/uploads?folder=${folder}`, form);
  return data.url;
}

export default api;
