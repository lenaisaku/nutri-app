import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import Avatar from '../components/Avatar'
import { useConfirm } from '../components/ConfirmDialog'
import './Nutri.css'

export default function Clients() {
  const confirm = useConfirm()
  const [pending, setPending] = useState([])
  const [active, setActive] = useState([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const [p, a] = await Promise.all([api.clients('pending'), api.clients('active')])
      setPending(p)
      setActive(a)
    } catch (e) {
      setError(e.message)
    }
  }, [])

  useEffect(() => { load() }, [load])

  async function run(action) {
    setError('')
    try {
      await action()
      await load()
    } catch (e) {
      setError(e.message)
    }
  }

  async function remove(c) {
    const ok = await confirm({
      title: 'Prekid saradnje',
      message: `${c.name} više neće biti tvoj klijent i izgubiće planove koje si mu dodelio.`,
      confirmText: 'Prekini saradnju',
      danger: true,
    })
    if (ok) run(() => api.removeClient(c.id))
  }

  return (
    <>
      <h1>Klijenti</h1>
      <p className="page__subtitle">Korisnici koji su te izabrali za nutricionistu.</p>

      {error && <div className="alert alert--error">{error}</div>}

      <div className="stack">
        {pending.length > 0 && (
          <section className="card">
            <h3>Zahtevi na čekanju ({pending.length})</h3>
            {pending.map(c => (
              <div className="person" key={c.id}>
                <Avatar user={c} />
                <div className="person__info">
                  <strong>{c.name}</strong>
                  <span className="muted">{c.email}</span>
                </div>
                <button className="btn btn--sm" onClick={() => run(() => api.acceptClient(c.id))}>Prihvati</button>
                <button className="btn btn--ghost btn--sm" onClick={() => run(() => api.rejectClient(c.id))}>Odbij</button>
              </div>
            ))}
          </section>
        )}

        <section className="card">
          <h3>Moji klijenti ({active.length})</h3>
          {active.length === 0 ? (
            <p className="empty">Još nemaš klijenata. Korisnici te biraju na stranici "Nutricionista".</p>
          ) : (
            active.map(c => (
              <div className="person" key={c.id}>
                <Avatar user={c} />
                <div className="person__info">
                  <strong>{c.name}</strong>
                  <span className="muted">{c.email}</span>
                </div>
                <Link className="btn btn--sm link-btn" to={`/clients/${c.id}`}>Otvori</Link>
                <button className="btn btn--outline-danger btn--sm" onClick={() => remove(c)}>Prekini</button>
              </div>
            ))
          )}
        </section>
      </div>
    </>
  )
}