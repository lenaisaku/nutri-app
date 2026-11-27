import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import Avatar from '../components/Avatar'
import Pagination from '../components/Pagination'
import { useConfirm } from '../components/ConfirmDialog'
import { Link } from 'react-router-dom'
import './Nutri.css'
const PAGE_SIZE = 9

export default function Nutritionists() {
  const confirm = useConfirm()
  const [advisor, setAdvisor] = useState(null)
  const [data, setData] = useState({ items: [], total: 0 })
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [msg, setMsg] = useState(null)
  const [checking, setChecking] = useState(false)

  const loadAdvisor = useCallback(() => api.myAdvisor().then(setAdvisor).catch(() => setAdvisor(null)), [])
  useEffect(() => { loadAdvisor() }, [loadAdvisor])

  useEffect(() => {
    const t = setTimeout(() => {
      api.nutritionists(q, page, PAGE_SIZE).then(setData).catch(() => setData({ items: [], total: 0 }))
    }, 250)
    return () => clearTimeout(t)
  }, [q, page])

  async function refreshStatus() {
    setChecking(true)
    try { await loadAdvisor(); setMsg({ type: 'ok', text: 'Status saradnje je osvežen.' }) }
    catch (e) { setMsg({ type: 'error', text: e.message }) }
    finally { setChecking(false) }
  }

  async function request(n) {
    setMsg(null)
    try {
      await api.requestAdvisor(n.id)
      await loadAdvisor()
      setMsg({ type: 'ok', text: `Zahtev je poslat nutricionisti ${n.name}.` })
    } catch (e) {
      setMsg({ type: 'error', text: e.message })
    }
  }

  async function leave() {
    const active = advisor.status === 'active'
    const ok = await confirm({
      title: active ? 'Prekid saradnje' : 'Otkazivanje zahteva',
      message: active
        ? 'Nutricionista više neće imati uvid u tvoju statistiku, a dodeljeni planovi se skidaju.'
        : 'Zahtev će biti otkazan.',
      confirmText: active ? 'Prekini' : 'Otkaži zahtev',
      danger: true,
    })
    if (!ok) return
    await api.leaveAdvisor()
    loadAdvisor()
  }

  return (
    <>
      <h1>Moj nutricionista</h1>
      <p className="page__subtitle">Nutricionista vidi tvoj profil i statistiku unosa i pravi ti planove ishrane.</p>

      {msg && <div className={`alert alert--${msg.type}`}>{msg.text}</div>}

      {advisor && (
        <section className="card person nu__current">
          <Avatar user={{ name: advisor.name, avatarUrl: advisor.avatarUrl }} size="lg" />
          <div className="person__info">
            <h3>{advisor.name}</h3>
            <span className={`badge ${advisor.status === 'pending' ? 'badge--warn' : ''}`}>
              {advisor.status === 'pending' ? 'Zahtev na čekanju' : 'Aktivna saradnja'}
            </span>
          </div>
          <div className="row-actions">
          <button className="btn btn--ghost" onClick={refreshStatus} disabled={checking}>{checking ? 'Provera...' : 'Proveri status'}</button>
          <button className="btn btn--outline-danger" onClick={leave}>
            {advisor.status === 'pending' ? 'Otkaži zahtev' : 'Prekini saradnju'}
          </button>
          </div>
        </section>
      )}
      {advisor?.status === 'active' && (
  <Link className="btn link-btn" to={`/chat/${advisor.nutritionistId}`}>Pošalji poruku nutricionisti</Link>
)}

      <h2 className="cd__title">Nutricionisti</h2>
      <div className="toolbar">
        <input placeholder="Pretraga po imenu..." value={q} onChange={e => { setQ(e.target.value); setPage(1) }} />
      </div>

      {data.items.length === 0 ? (
        <section className="card"><p className="empty">Nema nutricionista.</p></section>
      ) : (
        <div className="cards">
          {data.items.map(n => (
            <section className="card tile" key={n.id}>
              <div className="person nu__head">
                <Avatar user={n} />
                <div className="person__info">
                  <h3>{n.name}</h3>
                  <span className="muted">{n.clients} {n.clients === 1 ? 'klijent' : 'klijenata'}</span>
                </div>
              </div>
              <p className="muted">{n.credentials || 'Bez navedenih kvalifikacija.'}</p>
              <button className="btn btn--sm" disabled={!!advisor} onClick={() => request(n)}>
                {advisor ? 'Već imaš nutricionistu' : 'Pošalji zahtev'}
              </button>
            </section>
          ))}
        </div>
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />
    </>
  )
}