import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { subscribeLive } from '../live'
import NotificationIcon from './NotificationIcon'
import './Notifications.css'

const when = iso =>
  new Date(iso).toLocaleString('sr-Latn-RS', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })

export default function NotificationBell() {
  const nav = useNavigate()
  const ref = useRef(null)
  const [data, setData] = useState({ items: [], unread: 0 })
  const [open, setOpen] = useState(false)
  const [toast, setToast] = useState(null)

  const load = useCallback(() => api.notifications().then(setData).catch(() => {}), [])
  useEffect(() => { load() }, [load])

  useEffect(() => subscribeLive('notification', n => {
    setData(d => ({ items: [n, ...d.items].slice(0, 50), unread: d.unread + 1 }))
    setToast(n)
  }), [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 5000)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    const close = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  function toggle() {
    const next = !open
    setOpen(next)
    if (next && data.unread > 0) {
      api.markNotificationsRead().catch(() => {})
      setData(d => ({ ...d, unread: 0 }))
    }
  }

  async function clear() {
    await api.clearNotifications().catch(() => {})
    setData({ items: [], unread: 0 })
  }

  function go(n) {
    setOpen(false)
    if (n.link) nav(n.link)
  }

  return (
    <div className="bell" ref={ref}>
      <button className="bell__btn" aria-label="Obaveštenja" onClick={toggle}>
        <NotificationIcon type="bell" />
        {data.unread > 0 && <span className="bell__count">{data.unread > 9 ? '9+' : data.unread}</span>}
      </button>

      {open && (
        <div className="bell__panel">
          <div className="bell__head">
            <strong>Obaveštenja</strong>
            {data.items.length > 0 && <button className="link" onClick={clear}>Obriši sva</button>}
          </div>
          {data.items.length === 0 ? (
            <p className="empty bell__empty">Nema obaveštenja.</p>
          ) : (
            <ul className="bell__list">
              {data.items.map(n => (
                <li key={n.id}>
                  <button className={`bell__item ${n.read ? '' : 'bell__item--new'}`} onClick={() => go(n)}>
                    <span className="bell__icon"><NotificationIcon type={n.type} /></span>
                    <span className="bell__text">
                      <strong>{n.title}</strong>
                      <span>{n.body}</span>
                      <small>{when(n.time)}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {toast && (
        <button className="toast" onClick={() => { go(toast); setToast(null) }}>
          <span className="bell__icon"><NotificationIcon type={toast.type} /></span>
          <span className="bell__text"><strong>{toast.title}</strong><span>{toast.body}</span></span>
        </button>
      )}
    </div>
  )
}