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

function shortId(value) {
  if (!value) return '—'
  return value.length > 12 ? `${value.slice(0, 8)}…${value.slice(-4)}` : value
}

function formatEventTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('sr-RS')
}

function Events() {
  const { data, error } = usePolling(api.eventMonitor)
  if (!data) return <p className="loading">{error || 'Učitavanje...'}</p>

  return (
    <div className="stack">
      <section className="sys__intro card">
        <h3>Šta prikazuje monitor događaja?</h3>
        <p>
          Kada korisnik unese obrok, aplikacija beleži događaj u Redis-u. Pozadinski
          proces preuzima događaj, proverava dnevni kalorijski cilj i po potrebi šalje
          korisniku obaveštenje. Ovaj ekran prikazuje koliko je događaja zabeleženo,
          kako se obrađuju i da li je bilo grešaka.
        </p>
        <span className="sys__updated">Podaci se automatski osvežavaju svakih 5 sekundi.</span>
      </section>

      <section className="grid grid--stats">
        <Stat label="Ukupno zabeleženih događaja" value={data.streamLength} />
        <Stat label="Uspešno obrađeno" value={data.processed} />
        <Stat label="Neuspešno obrađeno" value={data.failed} />
        <Stat label="Poslato obaveštenja" value={data.notificationsSent} />
      </section>

      <section className="card">
        <div className="sys__section-heading">
          <div>
            <h3>Status obrade događaja</h3>
            <p className="muted">Tehnički pregled Redis procesa koji obrađuje unose obroka.</p>
          </div>
        </div>
        {data.groups.length === 0 ? <p className="empty">Trenutno nema aktivnih grupa za obradu.</p> : (
          <div className="table-wrap">
            <table className="table sys__events-table">
              <thead><tr><th>Proces</th><th>Aktivnih radnika</th><th>Čeka potvrdu</th><th>Čeka obradu</th></tr></thead>
              <tbody>
                {data.groups.map(g => (
                  <tr key={g.name}>
                    <td><span className="sys__group-name">{g.name}</span></td>
                    <td>{g.consumers}</td>
                    <td>{g.pending > 0 ? <span className="badge badge--red">{g.pending}</span> : <span className="sys__zero">0</span>}</td>
                    <td>{g.lag ?? 'Nije dostupno'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="sys__glossary">
          <p><strong>Čeka potvrdu:</strong> događaj je preuzet, ali još nije potvrđeno da je obrada završena.</p>
          <p><strong>Čeka obradu:</strong> događaji koji još nisu preuzeti za obradu.</p>
        </div>
      </section>

      <section className="card">
        <div className="sys__section-heading">
          <div>
            <h3>Poslednji zabeleženi unosi obroka</h3>
            <p className="muted">Prikaz poslednjih 10 događaja iz sistema.</p>
          </div>
        </div>
        {data.recent.length === 0 ? <p className="empty">Još nema događaja. Unesi obrok kao korisnik da bi se pojavio zapis.</p> : (
          <div className="table-wrap">
            <table className="table sys__events-table">
              <thead><tr><th>Vreme događaja</th><th>Korisnik (ID)</th><th>Datum obroka</th><th>Namirnica (ID)</th></tr></thead>
              <tbody>
                {data.recent.map(e => (
                  <tr key={e.id}>
                    <td className="sys__event-time">{formatEventTime(e.time)}</td>
                    <td><code className="sys__id" title={e.userId || ''}>{shortId(e.userId)}</code></td>
                    <td>{e.date || '—'}</td>
                    <td><code className="sys__id" title={e.foodId || ''}>{shortId(e.foodId)}</code></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="sys__footnote">ID vrednosti su tehničke oznake iz baze, a ne nazivi korisnika i namirnica.</p>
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
      <p className="page__subtitle">Administracija sesija, praćenje obrade događaja i slanje obaveštenja korisnicima.</p>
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