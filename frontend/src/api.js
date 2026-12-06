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

  adminLookups: kind => req(`/api/codebooks/${kind}`),
addLookup: (kind, name, nutrients, calorieAdjust) => req(`/api/codebooks/${kind}`, 'POST', { name, nutrients, calorieAdjust }),
updateLookupCalorieAdjust: (name, percent) => req(`/api/codebooks/goals/${encodeURIComponent(name)}/calorie-adjust`, 'PUT', { percent }),
renameLookup: (kind, oldName, name) => req(`/api/codebooks/${kind}/${encodeURIComponent(oldName)}`, 'PUT', { name }),
updateLookupNutrients: (kind, name, nutrients) => req(`/api/codebooks/${kind}/${encodeURIComponent(name)}/nutrients`, 'PUT', { nutrients }),
deleteLookup: (kind, name) => req(`/api/codebooks/${kind}/${encodeURIComponent(name)}`, 'DELETE'),
  audit: (page = 1, pageSize = 15) => req(`/api/admin/audit?page=${page}&pageSize=${pageSize}`),
  setRole: (id, role) => req(`/api/users/${id}/role`, 'PUT', { role }),
  adminStats: () => req('/api/users/stats'),

  getDay: date => req(`/api/meals?date=${date}`),
  getWeek: start => req(`/api/meals/week?start=${start}`),
  addMeal: data => req('/api/meals', 'POST', data),
  deleteMeal: (date, id) => req(`/api/meals/${date}/${encodeURIComponent(id)}`, 'DELETE'),

  // slične namirnice
similar: id => req(`/api/foods/${id}/similar`),
similarSuggestions: id => req(`/api/foods/${id}/similar/suggestions`),
linkSimilar: (id, otherId, score) => req(`/api/foods/${id}/similar`, 'PUT', { otherId, score }),
unlinkSimilar: (id, otherId) => req(`/api/foods/${id}/similar/${otherId}`, 'DELETE'),

// recepti
recipes: (q = '', mine = false, safeOnly = false, page = 1, pageSize = 9, goal = '') =>
  req(`/api/recipes?q=${encodeURIComponent(q)}&mine=${mine}&safeOnly=${safeOnly}&page=${page}&pageSize=${pageSize}&goal=${encodeURIComponent(goal)}`),
recipe: id => req(`/api/recipes/${id}`),
createRecipe: data => req('/api/recipes', 'POST', data),
updateRecipe: (id, data) => req(`/api/recipes/${id}`, 'PUT', data),
deleteRecipe: id => req(`/api/recipes/${id}`, 'DELETE'),

nutritionists: (q = '', page = 1, pageSize = 9) =>
  req(`/api/advisor/nutritionists?q=${encodeURIComponent(q)}&page=${page}&pageSize=${pageSize}`),
myAdvisor: () => req('/api/advisor/me'),
requestAdvisor: id => req(`/api/advisor/request/${id}`, 'POST'),
leaveAdvisor: () => req('/api/advisor/me', 'DELETE'),

clients: (status = 'active') => req(`/api/clients?status=${status}`),
acceptClient: id => req(`/api/clients/${id}/accept`, 'POST'),
rejectClient: id => req(`/api/clients/${id}/reject`, 'POST'),
removeClient: id => req(`/api/clients/${id}`, 'DELETE'),
clientProfile: id => req(`/api/clients/${id}/profile`),
clientWeek: (id, start) => req(`/api/clients/${id}/week?start=${start}`),
clientDay: (id, date) => req(`/api/clients/${id}/day?date=${date}`),
clientPlans: id => req(`/api/clients/${id}/plans`),

plans: () => req('/api/plans'),
myPlans: () => req('/api/plans/mine'),
plan: id => req(`/api/plans/${id}`),
createPlan: data => req('/api/plans', 'POST', data),
updatePlan: (id, data) => req(`/api/plans/${id}`, 'PUT', data),
deletePlan: id => req(`/api/plans/${id}`, 'DELETE'),
assignPlan: (id, clientId) => req(`/api/plans/${id}/assign`, 'POST', { clientId }),
unassignPlan: (id, clientId) => req(`/api/plans/${id}/assign/${clientId}`, 'DELETE'),

clientNote: id => req(`/api/clients/${id}/note`),
saveClientNote: (id, note) => req(`/api/clients/${id}/note`, 'PUT', { note }),
saveClientPreferences: (id, data) => req(`/api/clients/${id}/preferences`, 'PUT', data),

uploadFoodImage: (id, file) => { const fd = new FormData(); fd.append('file', file); return req(`/api/foods/${id}/image`, 'POST', fd) },
uploadRecipeImage: (id, file) => { const fd = new FormData(); fd.append('file', file); return req(`/api/recipes/${id}/image`, 'POST', fd) },

allergyCheck: foodId => req(`/api/foods/${encodeURIComponent(foodId)}/allergy-check`),
  popular: (top = 10) => req(`/api/popular?top=${top}`),

notifications: () => req('/api/notifications'),
markNotificationsRead: () => req('/api/notifications/read', 'POST'),
clearNotifications: () => req('/api/notifications', 'DELETE'),

//messageClient: (id, text) => req(`/api/messages/to-client/${id}`, 'POST', { text }),
//messageAdvisor: text => req('/api/messages/to-advisor', 'POST', { text }),

sessions: () => req('/api/admin/monitor/sessions'),
revokeSessions: userId => req(`/api/admin/monitor/sessions/${userId}`, 'DELETE'),
eventMonitor: () => req('/api/admin/monitor/events'),
announce: (title, body, role) => req('/api/admin/announcements', 'POST', { title, body, role }),

//replyTo: (userId, text) => req(`/api/messages/reply/${userId}`, 'POST', { text }),

chatPartners: () => req('/api/chat/partners'),
chatUnread: () => req('/api/chat/unread'),
chatMessages: id => req(`/api/chat/${id}`),
sendChat: (id, text) => req(`/api/chat/${id}`, 'POST', { text }),
chatRead: id => req(`/api/chat/${id}/read`, 'POST'),

}