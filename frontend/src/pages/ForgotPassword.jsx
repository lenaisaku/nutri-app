import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import Logo from '../components/Logo'
import './AuthPages.css'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await api.forgotPassword(email)
      setSent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="simple">
      <div className="simple__card">
        <Logo />
        <h1>Zaboravljena lozinka</h1>
        {sent ? (
          <p>Ako nalog sa tom adresom postoji, poslali smo link za resetovanje. Link važi 30 minuta.</p>
        ) : (
          <form className="simple__form" onSubmit={submit}>
            <p>Unesi email i poslaćemo ti link za novu lozinku.</p>
            <label className="field">
              <span>Email</span>
              <input
                type="text"
                inputMode="email"
                name="reset-email"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="ime@email.com"
                required
              />
            </label>
            {error && <div className="alert alert--error">{error}</div>}
            <button className="btn" type="submit" disabled={loading}>{loading ? 'Slanje...' : 'Pošalji link'}</button>
          </form>
        )}
        <Link className="link" to="/login">← Nazad na prijavu</Link>
      </div>
    </div>
  )
}