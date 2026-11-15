import { useState } from 'react'
import { api } from '../api'
import Logo from '../components/Logo'
import './Login.css'

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const isLogin = mode === 'login'

  async function submit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (!isLogin) await api.register(name, email, password)
      onLogin(await api.login(email, password))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth">
      <div className="auth__panel">
        <div className="auth__box">
          <Logo />
          <h1 className="auth__title">{isLogin ? 'Dobrodošla nazad' : 'Napravi nalog'}</h1>
          <p className="auth__subtitle">
            {isLogin ? 'Prijavi se da pratiš svoje obroke.' : 'Počni da pratiš ishranu već danas.'}
          </p>

          <form className="auth__form" onSubmit={submit}>
            {!isLogin && (
              <label className="field">
                <span>Ime</span>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="Tvoje ime" required />
              </label>
            )}
            <label className="field">
              <span>Email</span>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="ime@email.com" required />
            </label>
            <label className="field">
              <span>Lozinka</span>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Najmanje 6 karaktera" required />
            </label>

            {error && <div className="auth__error">{error}</div>}

            <button className="btn" type="submit" disabled={loading}>
              {loading ? 'Sačekaj...' : isLogin ? 'Prijavi se' : 'Registruj se'}
            </button>
          </form>

          <p className="auth__switch">
            {isLogin ? 'Nemaš nalog?' : 'Već imaš nalog?'}{' '}
            <button type="button" className="link" onClick={() => { setMode(isLogin ? 'register' : 'login'); setError('') }}>
              {isLogin ? 'Registracija' : 'Prijava'}
            </button>
          </p>
        </div>
      </div>

      <div className="auth__hero">
        <div className="auth__hero-content">
          <Logo light />
          <h2>Jedi pametnije.<br />Prati šta unosiš.</h2>
          <p>Personalizovane preporuke namirnica prema tvojim ciljevima i alergijama.</p>
        </div>
      </div>
    </div>
  )
}