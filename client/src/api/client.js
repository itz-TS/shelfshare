const BASE_URL = import.meta.env.VITE_API_URL || '';
const TOKEN_KEY = 'shelfshare_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(status, message, details = []) {
    super(message);
    this.status = status;
    this.details = details;
  }

  // { email: 'Enter a valid email', ... } for showing errors under form fields
  fieldErrors() {
    return Object.fromEntries(this.details.map((d) => [d.field, d.message]));
  }
}

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

async function request(path, { method = 'GET', body, params } = {}) {
  let url = `${BASE_URL}/api${path}`;
  if (params) {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
    );
    if (qs.toString()) url += `?${qs}`;
  }

  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, "Can't reach the server. Is the API running?");
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(res.status, data.error?.message || res.statusText, data.error?.details);
  }
  return data;
}

export const api = {
  register: (body) => request('/auth/register', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  me: () => request('/auth/me'),

  listItems: (params) => request('/items', { params }),
  getItem: (id) => request(`/items/${id}`),
  createItem: (body) => request('/items', { method: 'POST', body }),
  updateItem: (id, body) => request(`/items/${id}`, { method: 'PATCH', body }),
  deleteItem: (id) => request(`/items/${id}`, { method: 'DELETE' }),
  itemHistory: (id) => request(`/items/${id}/history`),
  borrowItem: (id, body) => request(`/items/${id}/borrow`, { method: 'POST', body }),

  listLoans: (params) => request('/loans', { params }),
  returnLoan: (id) => request(`/loans/${id}/return`, { method: 'POST' }),
  stats: () => request('/loans/stats'),
};
