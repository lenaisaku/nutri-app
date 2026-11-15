import { useState } from 'react'
import { api } from '../api'

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    try {
      if (mode === 'register') await api.register(name, email, password)
      onLogin(await api.login(email, password))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div style={{ maxWidth: 360, margin: '80px auto' }}>
      <h2>{mode === 'login' ? 'Prijava' : 'Registracija'}</h2>
      <form onSubmit={submit} style={{ display: 'grid', gap: 8 }}>
        {mode === 'register' && (
          <input placeholder="Ime" value={name} onChange={e => setName(e.target.value)} required />
        )}
        <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
        <input type="password" placeholder="Lozinka (min 6)" value={password} onChange={e => setPassword(e.target.value)} required />
        <button type="submit">{mode === 'login' ? 'Prijavi se' : 'Registruj se'}</button>
        {error && <p style={{ color: 'crimson' }}>{error}</p>}
      </form>
      <p>
        <a href="#" onClick={e => { e.preventDefault(); setMode(mode === 'login' ? 'register' : 'login') }}>
          {mode === 'login' ? 'Nemaš nalog? Registracija' : 'Već imaš nalog? Prijava'}
        </a>
      </p>
    </div>
  )
}