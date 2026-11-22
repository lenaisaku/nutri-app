import { useState } from 'react'

export default function MessageBox({ title, hint, onSend }) {
  const [text, setText] = useState('')
  const [msg, setMsg] = useState(null)
  const [sending, setSending] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setMsg(null)
    setSending(true)
    try {
      await onSend(text.trim())
      setText('')
      setMsg({ type: 'ok', text: 'Poruka je poslata.' })
    } catch (err) {
      setMsg({ type: 'error', text: err.message })
    } finally {
      setSending(false)
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h3>{title}</h3>
      <p className="muted">{hint}</p>
      <label className="field cd__gap">
        <textarea rows={3} maxLength={1000} value={text} onChange={e => setText(e.target.value)} required />
      </label>
      {msg && <div className={`alert alert--${msg.type} cd__gap`}>{msg.text}</div>}
      <button className="btn cd__gap" type="submit" disabled={sending || !text.trim()}>
        {sending ? 'Slanje...' : 'Pošalji'}
      </button>
    </form>
  )
}