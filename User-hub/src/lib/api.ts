const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:7291/api';

// ================= TOKENS =================

let accessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

const REFRESH_TOKEN_KEY = 'refreshToken';

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

export const getAccessToken = () => accessToken;

export const clearAccessToken = () => {
  accessToken = null;
};

export const setRefreshToken = (token: string | null) => {
  if (token) {
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }
};

export const getRefreshToken = () => {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
};

// ================= REFRESH =================

export const refreshAccessToken = async (): Promise<string | null> => {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshToken = getRefreshToken();
      if (!refreshToken) return null;

      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(refreshToken),
      });

      if (!res.ok) return null;

      const data = await res.json();

      setAccessToken(data.accessToken);
      setRefreshToken(data.refreshToken); // 🔁 rotate

      return data.accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

// ================= FETCH WRAPPER =================

const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
  const headers = new Headers(options.headers);

  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  let res = await fetch(url, {
    ...options,
    headers,
  });

  if (res.status === 401 && accessToken) {
    const newToken = await refreshAccessToken();

    if (!newToken) return res;

    headers.set('Authorization', `Bearer ${newToken}`);

    res = await fetch(url, {
      ...options,
      headers,
    });
  }

  return res;
};

// ================= AUTH API =================

export const authApi = {
  register: (username: string, email: string, password: string) =>
    fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password }),
    }).then(res => res.json()),

  login: async (email: string, password: string) => {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (!res.ok || !data?.accessToken || !data?.refreshToken) {
      throw new Error(data?.error || 'Invalid credentials');
    }

    setRefreshToken(data.refreshToken);

    return data;
  },

  logout: async () => {
    const refreshToken = getRefreshToken();

    if (refreshToken) {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(refreshToken),
      });
    }

    setRefreshToken(null);
  },
};

// ================= USERS API =================

export const usersApi = {
  getAll: () =>
    fetchWithAuth(`${API_BASE_URL}/users`).then(res => res.json()),

  getById: (id: number) =>
    fetchWithAuth(`${API_BASE_URL}/users/${id}`).then(res => res.json()),

  update: (
    id: number,
    data: { username: string; email: string; role: string }
  ) =>
    fetchWithAuth(`${API_BASE_URL}/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }).then(res => res.json()),

  delete: (id: number) =>
    fetchWithAuth(`${API_BASE_URL}/users/${id}`, {
      method: 'DELETE',
    }).then(res => res.json()),
};
