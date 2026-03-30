// ============================================
// api.js – Client API (remplace Firebase)
// Toutes les requêtes vers le backend local
// ============================================

const API_BASE = '/api';

// ---- Token management ----
function getToken()         { return localStorage.getItem('od_token'); }
function setToken(t)        { localStorage.setItem('od_token', t); }
function removeToken()      { localStorage.removeItem('od_token'); localStorage.removeItem('od_user'); }
function getCachedUser()    { try { return JSON.parse(localStorage.getItem('od_user') || 'null'); } catch(e) { return null; } }
function setCachedUser(u)   { localStorage.setItem('od_user', JSON.stringify(u)); }

// ---- Generic fetch ----
async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  } catch(networkErr) {
    throw new Error('Impossible de joindre le serveur. Vérifiez votre connexion.');
  }

  let data = {};
  try { data = await res.json(); } catch(e) { /* réponse vide */ }

  if (!res.ok) {
    // Token expiré → déconnecter
    if (res.status === 401 && endpoint !== '/auth/login' && endpoint !== '/auth/register') {
      removeToken();
      if (typeof showLogin === 'function') showLogin();
    }
    throw new Error(data.error || `Erreur serveur (${res.status})`);
  }
  return data;
}

// ---- Auth ----
const Auth = {
  async login(email, password) {
    const data = await apiFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    setToken(data.token);
    setCachedUser(data.user);
    return data.user;
  },
  async register(name, email, password, phone, role) {
    const data = await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password, phone, role }) });
    setToken(data.token);
    setCachedUser(data.user);
    return data.user;
  },
  async resetPassword(email) {
    return apiFetch('/auth/reset-password', { method: 'POST', body: JSON.stringify({ email }) });
  },
  async changePassword(currentPassword, newPassword) {
    return apiFetch('/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) });
  },
  logout() {
    removeToken();
  },
  isLoggedIn() {
    return !!getToken();
  }
};

// ---- Users ----
const Users = {
  async me()              { return apiFetch('/users/me'); },
  async update(data)      { return apiFetch('/users/me', { method: 'PUT', body: JSON.stringify(data) }); },
  async getAll()          { return apiFetch('/users'); },
  async create(data)      { return apiFetch('/users', { method: 'POST', body: JSON.stringify(data) }); },
  async updateUser(id, d) { return apiFetch(`/users/${id}`, { method: 'PUT', body: JSON.stringify(d) }); },
  async deleteUser(id)    { return apiFetch(`/users/${id}`, { method: 'DELETE' }); },
};

// ---- Pharmacies ----
const Pharmacies = {
  async getAll()       { return apiFetch('/pharmacies'); },
  async getActive()    { return apiFetch('/pharmacies/active'); },
  async getById(id)    { return apiFetch(`/pharmacies/${id}`); },
  async create(data)   { return apiFetch('/pharmacies', { method: 'POST', body: JSON.stringify(data) }); },
  async update(id, d)  { return apiFetch(`/pharmacies/${id}`, { method: 'PUT', body: JSON.stringify(d) }); },
  async remove(id)     { return apiFetch(`/pharmacies/${id}`, { method: 'DELETE' }); },
};

// ---- Prescriptions ----
const Prescriptions = {
  async getAll()       { return apiFetch('/prescriptions'); },
  async getById(id)    { return apiFetch(`/prescriptions/${id}`); },
  async create(data)   {
    // multipart if image file
    if (data._file) {
      const token = getToken();
      const fd = new FormData();
      fd.append('file', data._file);
      delete data._file;
      Object.keys(data).forEach(k => fd.append(k, typeof data[k] === 'object' ? JSON.stringify(data[k]) : data[k]));
      const res = await fetch(`${API_BASE}/prescriptions`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: fd
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Erreur upload');
      return result;
    }
    return apiFetch('/prescriptions', { method: 'POST', body: JSON.stringify(data) });
  },
  async update(id, d)  { return apiFetch(`/prescriptions/${id}`, { method: 'PUT', body: JSON.stringify(d) }); },
};

// ---- Orders ----
const Orders = {
  async getAll()       { return apiFetch('/orders'); },
  async getById(id)    { return apiFetch(`/orders/${id}`); },
  async create(data)   { return apiFetch('/orders', { method: 'POST', body: JSON.stringify(data) }); },
  async update(id, d)  { return apiFetch(`/orders/${id}`, { method: 'PUT', body: JSON.stringify(d) }); },
};

// ---- Wallet ----
const Wallet = {
  async get()                      { return apiFetch('/wallet'); },
  async topup(amount, method)      { return apiFetch('/wallet/topup', { method: 'POST', body: JSON.stringify({ amount, method }) }); },
  async withdraw(amount, method, accountNumber) {
    return apiFetch('/wallet/withdraw', { method: 'POST', body: JSON.stringify({ amount, method, accountNumber }) });
  },
};

// ---- Notifications ----
const Notifications = {
  async getAll()         { return apiFetch('/notifications'); },
  async markRead(id)     { return apiFetch(`/notifications/${id}/read`, { method: 'PUT' }); },
  async markAllRead()    { return apiFetch('/notifications/read-all', { method: 'PUT' }); },
};

// ---- Support ----
const Support = {
  async getMessages()   { return apiFetch('/support'); },
  async send(text, chatId) { return apiFetch('/support', { method: 'POST', body: JSON.stringify({ text, chatId }) }); },
};

// ---- Settings ----
const Settings = {
  async get()       { return apiFetch('/settings'); },
  async update(d)   { return apiFetch('/settings', { method: 'PUT', body: JSON.stringify(d) }); },
};

// ---- Stats ----
const StatsAPI = {
  async get() { return apiFetch('/stats'); },
};

// ---- Withdrawals (admin) ----
const Withdrawals = {
  async getAll()       { return apiFetch('/withdrawals'); },
  async update(id, d)  { return apiFetch(`/withdrawals/${id}`, { method: 'PUT', body: JSON.stringify(d) }); },
};

// ---- File upload ----
async function uploadFile(file) {
  const token = getToken();
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
    body: fd
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Erreur upload');
  return data.url;
}
