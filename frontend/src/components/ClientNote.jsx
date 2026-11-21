import { useEffect, useState } from 'react'
import { api } from '../api'

export default function ClientNote({ clientId }) {
  const [note, setNote] = useState('')
  const [saved, setSaved] = useState('')
  const [msg, setMsg] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.clientNote(clientId).then(r => { setNote(r.note ?? ''); setSaved(r.note ?? '') }).catch(() => {})
  }, [clientId])

  async function save() {
    setMsg(null)
    setSaving(true)
    try {
      await api.saveClientNote(clientId, note)
      setSaved(note.trim())
      setNote(note.trim())
      setMsg({ type: 'ok', text: 'Beleška je sačuvana.' })
    } catch (e) {
      setMsg({ type: 'error', text: e.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="card">
      <h3>Rezime i beleške</h3>
      <p className="muted">Vidiš samo ti. Npr. zdravstvene napomene, dogovor sa klijentom, napredak.</p>
      <label className="field cd__gap">
        <textarea rows={5} maxLength={2000} value={note} onChange={e => setNote(e.target.value)} />
      </label>
      {msg && <div className={`alert alert--${msg.type} cd__gap`}>{msg.text}</div>}
      <button className="btn cd__gap" disabled={note.trim() === saved || saving} onClick={save}>
        {saving ? 'Čuvanje...' : 'Sačuvaj belešku'}
      </button>
    </section>
  )
}