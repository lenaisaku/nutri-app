import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { subscribeLive } from '../live'

export default function ChatBadge() {
  const [n, setN] = useState(0)
  const load = useCallback(() => api.chatUnread().then(r => setN(r.unread)).catch(() => {}), [])

  useEffect(() => { load() }, [load])
  useEffect(() => subscribeLive('chatMessage', () => setTimeout(load, 700)), [load])
  useEffect(() => {
    window.addEventListener('chat:read', load)
    return () => window.removeEventListener('chat:read', load)
  }, [load])

  return n > 0 ? <span className="nav-badge">{n > 9 ? '9+' : n}</span> : null
}