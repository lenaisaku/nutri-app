import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth/AuthContext'
import { ROLE_LABELS } from '../constants'
import { useConfirm } from '../components/ConfirmDialog'
import './System.css'

const TABS = [
  { key: 'sessions', label: 'Aktivne sesije' },
  { key: 'events', label: 'Monitor događaja' },
  { key: 'announce', label: 'Obaveštenje' },
]

// ponavlja ucitavanje na svakih 5 s
function usePolling(fn) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => fn().then(d => { setData(d); setError('') }).catch(e => setError(e.message)), [fn])
  useEffect(() => {
    load()
    const t = setInterval(load, 5000)
    return () => clearInterval(t)
  }, [load])
  return { data, error, load }
}

const Stat = ({ label, value }) => (
  <div className="card stat">
    <span className="stat__label">{label}</span>
    <span className="stat__value">{value ?? '-'}</span>
  </div>
)

function Sessions() {
  const { user: me } = useAuth()
  const confirm = useConfirm()
  const { data, error, load } = usePolling(api.sessions)

  async function revoke(s) {
    const ok = await confirm({
      title: 'Odjava korisnika',
      message: `${s.name} će biti odjavljen sa svih uređaja (${s.sessions}).`,
      confirmText: 'Odjavi',
      danger: true,
    })
    if (!ok) return
    await api.revokeSessions(s.userId).catch(() => {})
    load()
  }

  if (!data) return <p className="loading">{error || 'Učitavanje...'}</p>

  return (
    <div className="stack">
      <section className="grid grid--stats">
        <Stat label="Aktivnih sesija" value={data.total} />
        <Stat label="Prijavljenih korisnika" value={data.users} />
        {Object.entries(data.byRole).map(([r, n]) => <Stat key={r} label={ROLE_LABELS[r] ?? r} value={n} />)}
      </section>
      <section className="card">
        <h3>Ko je prijavljen</h3>
        <p className="muted">Podaci iz Redisa (ključevi <code>sess:*</code>), osvežavaju se na 5 s.</p>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Ime</th><th>Email</th><th>Uloga</th><th>Uređaja</th><th>Ističe za</th><th></th></tr></thead>
            <tbody>
              {data.items.map(s => (
                <tr key={s.userId}>
                  <td>{s.name}</td>
                  <td>{s.email}</td>
                  <td><span className="badge">{ROLE_LABELS[s.role] ?? s.role}</span></td>
                  <td>{s.sessions}</td>
                  <td>{s.minutesLeft} min</td>
                  <td className="sys__right">
                    <button className="btn btn--outline-danger btn--sm" disabled={s.userId === me.id} onClick={() => revoke(s)}>
                      Odjavi
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function Events() {
  const { data, error } = usePolling(api.eventMonitor)
  if (!data) return <p className="loading">{error || 'Učitavanje...'}</p>

  return (
    <div className="stack">
      <section className="grid grid--stats">
        <Stat label="Događaja u streamu" value={data.streamLength} />
        <Stat label="Obrađeno" value={data.processed} />
        <Stat label="Neuspešno" value={data.failed} />
        <Stat label="Poslato obaveštenja" value={data.notificationsSent} />
      </section>

      <section className="card">
        <h3>Consumer grupe</h3>
        <p className="muted">Stream <code>events:meals</code>. Pending = pročitano, a nepotvrđeno; lag = čeka na obradu.</p>
        {data.groups.length === 0 ? <p className="empty">Nema grupa.</p> : (
          <table className="table">
            <thead><tr><th>Grupa</th><th>Consumera</th><th>Pending</th><th>Lag</th></tr></thead>
            <tbody>
              {data.groups.map(g => (
                <tr key={g.name}>
                  <td>{g.name}</td><td>{g.consumers}</td>
                  <td>{g.pending > 0 ? <span className="badge badge--red">{g.pending}</span> : 0}</td>
                  <td>{g.lag ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card">
        <h3>Poslednji događaji</h3>
        {data.recent.length === 0 ? <p className="empty">Još nema događaja. Unesi obrok kao korisnik.</p> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Vreme</th><th>Korisnik</th><th>Datum</th><th>Namirnica</th></tr></thead>
              <tbody>
                {data.recent.map(e => (
                  <tr key={e.id}>
                    <td>{new Date(e.time).toLocaleTimeString('sr-RS')}</td>
                    <td className="sys__mono">{e.userId.slice(0, 8)}…</td>
                    <td>{e.date}</td><td>{e.foodId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

function Announce() {
  const [form, setForm] = useState({ title: '', body: '', role: '' })
  const [msg, setMsg] = useState(null)
  const [sending, setSending] = useState(false)
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setMsg(null)
    setSending(true)
    try {
      const res = await api.announce(form.title, form.body, form.role || null)
      setForm({ title: '', body: '', role: '' })
      setMsg({ type: 'ok', text: `Obaveštenje je poslato na ${res.sent} naloga.` })
    } catch (err) {
      setMsg({ type: 'error', text: err.message })
    } finally {
      setSending(false)
    }
  }

  return (
    <form className="card sys__form" onSubmit={submit}>
      <h3>Globalno obaveštenje</h3>
      <p className="muted">Svaki primalac dobija obaveštenje u zvoncu, uživo ako je prijavljen.</p>
      <label className="field">
        <span>Kome</span>
        <select value={form.role} onChange={set('role')}>
          <option value="">Svima</option>
          <option value="User">Samo korisnicima</option>
          <option value="Nutritionist">Samo nutricionistima</option>
        </select>
      </label>
      <label className="field">
        <span>Naslov</span>
        <input value={form.title} onChange={set('title')} required minLength={2} maxLength={80} />
      </label>
      <label className="field">
        <span>Poruka</span>
        <textarea rows={4} value={form.body} onChange={set('body')} required minLength={2} maxLength={500} />
      </label>
      {msg && <div className={`alert alert--${msg.type}`}>{msg.text}</div>}
      <div><button className="btn" type="submit" disabled={sending}>{sending ? 'Slanje...' : 'Pošalji'}</button></div>
    </form>
  )
}

export default function System() {
  const [tab, setTab] = useState('sessions')
  return (
    <>
      <h1>Sistem</h1>
      <p className="page__subtitle">Pregled aktivnosti u realnom vremenu i obaveštenja za korisnike.</p>
      <div className="systabs">
        {TABS.map(t => (
          <button key={t.key} className={`systabs__tab ${tab === t.key ? 'systabs__tab--on' : ''}`} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'sessions' && <Sessions />}
      {tab === 'events' && <Events />}
      {tab === 'announce' && <Announce />}
    </>
  )
}