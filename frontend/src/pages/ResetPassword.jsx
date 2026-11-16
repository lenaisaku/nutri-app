import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import Logo from '../components/Logo'
import './AuthPages.css'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (password !== repeat) return setError('Lozinke se ne poklapaju.')
    setLoading(true)
    try {
      await api.resetPassword(token, password)
      setDone(true)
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
        <h1>Nova lozinka</h1>
        {done ? (
          <>
            <p>Lozinka je promenjena. Možeš da se prijaviš.</p>
            <Link className="btn" to="/login" style={{ textAlign: 'center', textDecoration: 'none' }}>Prijava</Link>
          </>
        ) : !token ? (
          <p>Link nije ispravan.</p>
        ) : (
          <form className="simple__form" onSubmit={submit}>
            <label className="field">
              <span>Nova lozinka</span>
              <input type="password" minLength={6} value={password} onChange={e => setPassword(e.target.value)} required />
            </label>
            <label className="field">
              <span>Ponovi lozinku</span>
              <input type="password" minLength={6} value={repeat} onChange={e => setRepeat(e.target.value)} required />
            </label>
            {error && <div className="alert alert--error">{error}</div>}
            <button className="btn" type="submit" disabled={loading}>Sačuvaj lozinku</button>
          </form>
        )}
      </div>
    </div>
  )
}