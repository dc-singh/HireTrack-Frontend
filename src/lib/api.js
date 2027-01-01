// All backend calls go through /api/v1 on the SAME origin.
// In production, netlify.toml forwards them to the Render backend.
// In development, vite.config.js does the same. The browser never needs the backend URL.
const BASE = "/api/v1";
const TOKEN_KEY = "ht_token";
const NETWORK_MESSAGE =
  "Can't reach the server right now. It may be waking up. Please try again in a moment.";

export const tokenStore = {
  get() {
    return localStorage.getItem(TOKEN_KEY) || "";
  },
  set(token) {
    localStorage.setItem(TOKEN_KEY, token);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
  },
};

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

function messageFrom(data, status) {
  if (data && typeof data.detail === "string") return data.detail;
  if (Array.isArray(data?.detail)) {
    return data.detail.map((d) => d.msg).filter(Boolean).join(". ");
  }
  if (status === 401) return "Invalid email or password.";
  if (status === 409) return "An account with this email already exists.";
  if (status >= 500) return "The server ran into a problem. Please try again.";
  return `Request failed (${status}).`;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function request(path, { method = "GET", json, form, signal } = {}) {
  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let body;
  if (json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  }
  if (form) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    body = new URLSearchParams(form).toString();
  }

  // Reads are safe to retry. This helps when the free Render service is waking up.
  const attempts = method === "GET" ? 3 : 1;
  let res;
  for (let i = 0; i < attempts; i++) {
    try {
      res = await fetch(BASE + path, { method, headers, body, signal });
      break;
    } catch (err) {
      if (err.name === "AbortError") throw err;
      if (i === attempts - 1) throw new ApiError(NETWORK_MESSAGE, 0, null);
      await sleep(1500 * (i + 1));
    }
  }

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && token && path !== "/auth/login") {
      tokenStore.clear();
      window.dispatchEvent(new Event("ht:session-expired"));
    }
    throw new ApiError(messageFrom(data, res.status), res.status, data);
  }
  return data;
}

export const api = {
  login: (email, password) =>
    request("/auth/login", { method: "POST", form: { username: email, password } }),
  register: (body) => request("/auth/register", { method: "POST", json: body }),
  me: () => request("/auth/me"),

  stats: () => request("/applications/stats"),
  listApplications: () => request("/applications"),
  createApplication: (body) => request("/applications", { method: "POST", json: body }),
  updateApplication: (id, body) => request(`/applications/${id}`, { method: "PATCH", json: body }),
  deleteApplication: (id) => request(`/applications/${id}`, { method: "DELETE" }),
  timeline: (id) => request(`/applications/${id}/timeline`),
};
