async function req(url, method = 'GET', body) {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'include',
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.message || 'Greška')
  }
  return res.json().catch(() => null)
}

export const api = {
  login: (email, password) => req('/api/auth/login', 'POST', { email, password }),
  register: (name, email, password) => req('/api/auth/register', 'POST', { name, email, password }),
  me: () => req('/api/auth/me'),
  logout: () => req('/api/auth/logout', 'POST'),
}