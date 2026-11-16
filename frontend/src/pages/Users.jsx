import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth/AuthContext'
import { ROLES, ROLE_LABELS } from '../constants'
import Avatar from '../components/Avatar'
import './Users.css'

export default function Users() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState([])
  const [error, setError] = useState('')

  const load = useCallback(
    () => api.users().then(setUsers).catch(e => setError(e.message)),
    []
  )
  useEffect(() => { load() }, [load])

  const pending = users.filter(u => u.role === 'PendingNutritionist')

  async function changeRole(id, role) {
    setError('')
    try {
      await api.setRole(id, role)
      setUsers(list => list.map(u => (u.id === id ? { ...u, role } : u)))
    } catch (err) {
      setError(err.message)
    }
  }

  async function decide(id, approve) {
    setError('')
    try {
      await (approve ? api.approveUser(id) : api.rejectUser(id))
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <>
      <h1>Korisnici</h1>
      <p className="page__subtitle">Uloge se menjaju odmah, bez ponovne prijave korisnika.</p>

      {error && <div className="alert alert--error users__error">{error}</div>}

      {pending.length > 0 && (
        <section className="card users__pending">
          <h3>Zahtevi nutricionista ({pending.length})</h3>
          {pending.map(u => (
            <div className="request" key={u.id}>
              <Avatar user={u} />
              <div className="request__info">
                <strong>{u.name}</strong>
                <span className="request__email">{u.email}</span>
                <p className="request__cred">{u.credentials || 'Nije naveo kvalifikacije.'}</p>
              </div>
              <div className="request__actions">
                <button className="btn btn--sm" onClick={() => decide(u.id, true)}>Odobri</button>
                <button className="btn btn--ghost btn--sm" onClick={() => decide(u.id, false)}>Odbij</button>
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th></th><th>Ime</th><th>Email</th><th>Uloga</th></tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td className="users__avatar"><Avatar user={u} /></td>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    {u.role === 'PendingNutritionist' ? (
                      <span className="badge">Čeka odobrenje</span>
                    ) : (
                      <select
                        className="users__select"
                        value={u.role}
                        disabled={u.id === me.id}
                        onChange={e => changeRole(u.id, e.target.value)}
                      >
                        {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                      </select>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}