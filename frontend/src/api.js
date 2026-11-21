async function req(url, method = 'GET', body) {
  const isForm = body instanceof FormData
  const res = await fetch(url, {
    method,
    headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    credentials: 'include',
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    const validation = data.errors && Object.values(data.errors).flat()[0]
    throw new Error(data.message || validation || 'Greška')
  }
  return res.json().catch(() => null)
}

export const api = {
  login: (email, password) => req('/api/auth/login', 'POST', { email, password }),
  register: (name, email, password, isNutritionist = false, credentials = null) =>
    req('/api/auth/register', 'POST', { name, email, password, isNutritionist, credentials }),

  forgotPassword: email => req('/api/auth/forgot-password', 'POST', { email }),
  resetPassword: (token, newPassword) => req('/api/auth/reset-password', 'POST', { token, newPassword }),
  confirmEmail: token => req('/api/auth/confirm-email', 'POST', { token }),
  changePassword: (currentPassword, newPassword) =>
    req('/api/profile/password', 'PUT', { currentPassword, newPassword }),
  changeEmail: (newEmail, password) => req('/api/profile/email', 'POST', { newEmail, password }),

  approveUser: id => req(`/api/users/${id}/approve`, 'POST'),
  rejectUser: id => req(`/api/users/${id}/reject`, 'POST'),
  me: () => req('/api/auth/me'),
  logout: () => req('/api/auth/logout', 'POST'),

  getProfile: () => req('/api/profile'),
  updateProfile: data => req('/api/profile', 'PUT', data),
  savePreferences: data => req('/api/profile/preferences', 'PUT', data),
  uploadAvatar: file => {
    const fd = new FormData()
    fd.append('file', file)
    return req('/api/profile/avatar', 'POST', fd)
  },
  lookups: () => req('/api/lookups'),

  searchFoods: (q = '', page = 1, pageSize = 10) =>
  req(`/api/foods?q=${encodeURIComponent(q)}&page=${page}&pageSize=${pageSize}`),
  createFood: data => req('/api/foods', 'POST', data),
  deleteFood: id => req(`/api/foods/${id}`, 'DELETE'),
  recommendations: () => req('/api/recommendations'),


  users: (q = '', role = '', page = 1, pageSize = 10) =>
  req(`/api/users?q=${encodeURIComponent(q)}&role=${encodeURIComponent(role)}&page=${page}&pageSize=${pageSize}`),
  blockUser: id => req(`/api/users/${id}/block`, 'POST'),
  unblockUser: id => req(`/api/users/${id}/unblock`, 'POST'),
  deleteUser: id => req(`/api/users/${id}`, 'DELETE'),


  getFood: id => req(`/api/foods/${id}`),
  updateFood: (id, data) => req(`/api/foods/${id}`, 'PUT', data),

  adminLookups: kind => req(`/api/admin/lookups/${kind}`),
  addLookup: (kind, name, nutrients) => req(`/api/admin/lookups/${kind}`, 'POST', { name, nutrients }),
  renameLookup: (kind, oldName, name) =>
    req(`/api/admin/lookups/${kind}/${encodeURIComponent(oldName)}`, 'PUT', { name }),
  deleteLookup: (kind, name) => req(`/api/admin/lookups/${kind}/${encodeURIComponent(name)}`, 'DELETE'),
  audit: (page = 1, pageSize = 15) => req(`/api/admin/audit?page=${page}&pageSize=${pageSize}`),
  setRole: (id, role) => req(`/api/users/${id}/role`, 'PUT', { role }),
  adminStats: () => req('/api/users/stats'),

  getDay: date => req(`/api/meals?date=${date}`),
  getWeek: start => req(`/api/meals/week?start=${start}`),
  addMeal: data => req('/api/meals', 'POST', data),
  deleteMeal: (date, id) => req(`/api/meals/${date}/${encodeURIComponent(id)}`, 'DELETE'),

}