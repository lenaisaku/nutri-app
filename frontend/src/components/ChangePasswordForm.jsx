import { useState } from 'react'
import { api } from '../api'

export default function ChangePasswordForm() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [repeat, setRepeat] = useState('')
  const [msg, setMsg] = useState(null)
  const [loading, setLoading] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setMsg(null)
    if (next !== repeat) return setMsg({ type: 'error', text: 'Nove lozinke se ne poklapaju.' })
    setLoading(true)
    try {
      await api.changePassword(current, next)
      setCurrent(''); setNext(''); setRepeat('')
      setMsg({ type: 'ok', text: 'Lozinka je promenjena. Ostali uređaji su odjavljeni.' })
    } catch (err) {
      setMsg({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className="security__form" onSubmit={submit} autoComplete="off">
      <h4>Promena lozinke</h4>
      <label className="field">
        <span>Trenutna lozinka</span>
        <input type="password" name="current-password" autoComplete="current-password" value={current} onChange={e => setCurrent(e.target.value)} required />
      </label>
      <label className="field">
        <span>Nova lozinka</span>
        <input type="password" name="new-password" autoComplete="new-password" minLength={6} value={next} onChange={e => setNext(e.target.value)} required />
      </label>
      <label className="field">
        <span>Ponovi novu lozinku</span>
        <input type="password" name="confirm-new-password" autoComplete="new-password" minLength={6} value={repeat} onChange={e => setRepeat(e.target.value)} required />
      </label>
      {msg && <div className={`alert alert--${msg.type}`}>{msg.text}</div>}
      <div><button className="btn" type="submit" disabled={loading}>Promeni lozinku</button></div>
    </form>
  )
}