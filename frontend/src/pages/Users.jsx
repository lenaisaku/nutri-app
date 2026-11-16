import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth/AuthContext'
import { ROLES, ROLE_LABELS } from '../constants'
import Avatar from '../components/Avatar'
import './Users.css'

export default function Users() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState([])
  const [q, setQ] = useState('')
  const [role, setRole] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(
    () => api.users(q, role).then(setUsers).catch(e => setError(e.message)),
    [q, role]
  )

  useEffect(() => {
    const t = setTimeout(load, 250)
    return () => clearTimeout(t)
  }, [load])

  const pending = users.filter(u => u.role === 'PendingNutritionist')

  async function run(action) {
    setError('')
    try {
      await action()
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  const changeRole = (id, r) => run(() => api.setRole(id, r))
  const decide = (id, approve) => run(() => (approve ? api.approveUser(id) : api.rejectUser(id)))
  const toggleBlock = u => run(() => (u.blocked ? api.unblockUser(u.id) : api.blockUser(u.id)))
  const remove = u => {
    if (!window.confirm(`Trajno obrisati nalog "${u.name}" (${u.email})? Ovo se ne može poništiti.`)) return
    run(() => api.deleteUser(u.id))
  }

  return (
    <>
      <h1>Korisnici</h1>
      <p className="page__subtitle">Uloge se menjaju odmah, a blokirani korisnici se odmah odjavljuju.</p>

      {error && <div className="alert alert--error users__error">{error}</div>}

      {pending.length > 0 && !q && !role && (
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

      <div className="toolbar">
        <input placeholder="Pretraga po imenu ili emailu..." value={q} onChange={e => setQ(e.target.value)} />
        <select value={role} onChange={e => setRole(e.target.value)}>
          <option value="">Sve uloge</option>
          {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          <option value="PendingNutritionist">Čeka odobrenje</option>
        </select>
      </div>

      <section className="card">
        {users.length === 0 ? (
          <p className="empty">Nema rezultata.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th></th><th>Ime</th><th>Email</th><th>Uloga</th><th></th></tr>
              </thead>
              <tbody>
                {users.map(u => {
                  const isMe = u.id === me.id
                  const locked = isMe || u.role === 'Admin'   
                  return (
                    <tr key={u.id} className={u.blocked ? 'users__row--blocked' : ''}>
                      <td className="users__avatar"><Avatar user={u} /></td>
                      <td>
                        {u.name} {isMe && <span className="badge">ti</span>}{' '}
                        {u.blocked && <span className="badge badge--red">Blokiran</span>}
                      </td>
                      <td>{u.email}</td>
                      <td>
                        {u.role === 'PendingNutritionist' ? (
                          <span className="badge">Čeka odobrenje</span>
                        ) : (
                          <select
                            className="users__select"
                            value={u.role}
                            disabled={isMe}
                            onChange={e => changeRole(u.id, e.target.value)}
                          >
                            {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                          </select>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button className="btn btn--ghost btn--sm" disabled={locked} onClick={() => toggleBlock(u)}>
                            {u.blocked ? 'Odblokiraj' : 'Blokiraj'}
                          </button>
                          <button className="btn btn--outline-danger btn--sm" disabled={locked} onClick={() => remove(u)}>
                            Obriši
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}