import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth/AuthContext'
import { subscribeLive } from '../live'
import Avatar from '../components/Avatar'
import './Nutri.css'
import './Chat.css'

const when = iso =>
  new Date(iso).toLocaleString('sr-Latn-RS', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })

export default function Chat() {
  const { id } = useParams()
  const nav = useNavigate()
  const { user } = useAuth()
  const [partners, setPartners] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const listRef = useRef(null)

  const loadPartners = useCallback(
    () => api.chatPartners().then(setPartners).catch(() => setPartners([])),
    []
  )
  useEffect(() => { loadPartners() }, [loadPartners])

  useEffect(() => {
    if (!id && partners?.length === 1) nav(`/chat/${partners[0].id}`, { replace: true })
  }, [id, partners, nav])

  useEffect(() => {
    setMessages([])
    setError('')
    if (!id) return
    api.chatMessages(id)
      .then(m => {
        setMessages(m)
        window.dispatchEvent(new Event('chat:read'))
        loadPartners()
      })
      .catch(e => setError(e.message))
  }, [id, loadPartners])

  useEffect(() => subscribeLive('chatMessage', m => {
    if (id && m.fromId === id) {
      setMessages(l => (l.some(x => x.id === m.id) ? l : [...l, m]))
      api.chatRead(id)
        .then(() => { window.dispatchEvent(new Event('chat:read')); loadPartners() })
        .catch(() => {})
    } else {
      loadPartners()
    }
  }), [id, loadPartners])

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [messages])

  async function send(e) {
    e?.preventDefault()
    const t = text.trim()
    if (!t || sending) return
    setSending(true)
    setError('')
    try {
      const m = await api.sendChat(id, t)
      setMessages(l => [...l, m])
      setText('')
      loadPartners()
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  function onKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) send(e)
  }

  if (!partners) return <p className="loading">Učitavanje...</p>

  const current = partners.find(p => p.id === id)
  const isUser = user.role === 'User'

  return (
    <>
      <h1>Poruke</h1>
      <p className="page__subtitle">Razgovor između nutricioniste i klijenta.</p>

      {partners.length === 0 ? (
        <section className="card">
          <p className="empty">
            {isUser
              ? <>Nemaš aktivnog nutricionistu. <Link to="/advisor">Izaberi nutricionistu</Link>.</>
              : <>Još nemaš klijenata. <Link to="/clients">Pogledaj zahteve</Link>.</>}
          </p>
        </section>
      ) : (
        <div className={`chat ${id ? 'chat--open' : ''}`}>
          <aside className="card chat__list">
            {partners.map(p => (
              <Link key={p.id} to={`/chat/${p.id}`} className={`chat__partner ${p.id === id ? 'chat__partner--on' : ''}`}>
                <Avatar user={p} />
                <span className="chat__pinfo">
                  <strong>{p.name}</strong>
                  <small>{p.lastText ?? 'Nema poruka'}</small>
                </span>
                {p.unread > 0 && <span className="nav-badge">{p.unread}</span>}
              </Link>
            ))}
          </aside>

          <section className="card chat__main">
            {!current ? (
              <p className="empty chat__placeholder">Izaberi razgovor.</p>
            ) : (
              <>
                <header className="chat__head">
                  <Link to="/chat" className="chat__back">←</Link>
                  <Avatar user={current} />
                  <strong>{current.name}</strong>
                  {!isUser && <Link className="btn btn--ghost btn--sm link-btn chat__open" to={`/clients/${current.id}`}>Profil klijenta</Link>}
                </header>

                <div className="chat__messages" ref={listRef}>
                  {messages.length === 0 && <p className="empty chat__placeholder">Još nema poruka. Napiši prvu.</p>}
                  {messages.map(m => (
                    <div key={m.id} className={`chat__msg ${m.fromId === user.id ? 'chat__msg--me' : ''}`}>
                      <p>{m.text}</p>
                      <small>{when(m.time)}</small>
                    </div>
                  ))}
                </div>

                {error && <div className="alert alert--error">{error}</div>}
                <form className="chat__form" onSubmit={send}>
                  <textarea
                    rows={2} maxLength={1000} placeholder="Napiši poruku... (Enter šalje)"
                    value={text} onChange={e => setText(e.target.value)} onKeyDown={onKey}
                  />
                  <button className="btn" type="submit" disabled={sending || !text.trim()}>Pošalji</button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </>
  )
}