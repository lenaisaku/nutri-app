import { useState } from 'react'
import { api } from '../api'
import Logo from '../components/Logo'
import { Link } from 'react-router-dom'
import './Login.css'

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const isLogin = mode === 'login'

  const [isNutri, setIsNutri] = useState(false)
  const [credentials, setCredentials] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (!isLogin) await api.register(name, email, password, isNutri, isNutri ? credentials : null)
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
          <h1 className="auth__title">{isLogin ? 'Dobrodošli nazad' : 'Napravi nalog'}</h1>
          <p className="auth__subtitle">
            {isLogin ? 'Prijavi se da pratiš svoje obroke.' : 'Počni da pratiš ishranu već danas.'}
          </p>

          <form className="auth__form" onSubmit={submit}>
            {!isLogin && (
              <>
                <div className="type-switch">
                  <button type="button" className={`type-switch__opt ${!isNutri ? 'type-switch__opt--on' : ''}`} onClick={() => setIsNutri(false)}>
                    Korisnik
                  </button>
                  <button type="button" className={`type-switch__opt ${isNutri ? 'type-switch__opt--on' : ''}`} onClick={() => setIsNutri(true)}>
                    Nutricionista
                  </button>
                </div>
                <label className="field">
                  <span>Ime</span>
                  <input value={name} onChange={e => setName(e.target.value)} placeholder="Ime i prezime" required />
                </label>
                {isNutri && (
                  <>
                    <label className="field">
                      <span>Kvalifikacije / broj licence</span>
                      <textarea rows={3} maxLength={500} value={credentials} onChange={e => setCredentials(e.target.value)} placeholder="Npr. diplomirani nutricionista, licenca br. ..." />
                    </label>
                    <p className="auth__hint">Nalog nutricioniste aktivira administrator nakon provere. Do tada možeš samo da podesiš profil.</p>
                  </>
                )}
              </>
            )}
            <label className="field">
              <span>Email</span>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="ime@email.com" required />
            </label>
            <label className="field">
              <span>Lozinka</span>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Najmanje 6 karaktera" required />
            </label>
            {isLogin && <Link className="link auth__forgot" to="/forgot-password">Zaboravljena lozinka?</Link>}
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