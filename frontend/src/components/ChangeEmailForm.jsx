import { useState } from 'react'
import { api } from '../api'

export default function ChangeEmailForm({ currentEmail }) {
  const [open, setOpen] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState(null)
  const [loading, setLoading] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setMsg(null)
    setLoading(true)
    try {
      const res = await api.changeEmail(newEmail, password)
      setMsg({ type: 'ok', text: res.message + ' Email se menja tek kad ga potvrdiš.' })
      setNewEmail(''); setPassword(''); setOpen(false)
    } catch (err) {
      setMsg({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="security__form">
      <h4>Email adresa</h4>
      <div className="security__email">
        <span>{currentEmail}</span>
        {!open && <button type="button" className="btn btn--ghost btn--sm" onClick={() => setOpen(true)}>Promeni</button>}
      </div>

      {open && (
        <form className="security__form" onSubmit={submit}>
          <label className="field">
            <span>Nova email adresa</span>
            <input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} required />
          </label>
          <label className="field">
            <span>Tvoja lozinka (potvrda identiteta)</span>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          </label>
          <div className="security__buttons">
            <button className="btn" type="submit" disabled={loading}>Pošalji link za potvrdu</button>
            <button className="btn btn--ghost" type="button" onClick={() => setOpen(false)}>Otkaži</button>
          </div>
        </form>
      )}
      {msg && <div className={`alert alert--${msg.type}`}>{msg.text}</div>}
    </div>
  )
}