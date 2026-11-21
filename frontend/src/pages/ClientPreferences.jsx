import { useEffect, useState } from 'react'
import { api } from '../api'
import Chip from './Chip'

const toggle = (list, name) => (list.includes(name) ? list.filter(x => x !== name) : [...list, name])
const same = (a, b) => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|')

export default function ClientPreferences({ clientId, goals: g0, allergens: a0 }) {
  const [lookups, setLookups] = useState({ goals: [], allergens: [] })
  const [saved, setSaved] = useState({ goals: g0, allergens: a0 })
  const [goals, setGoals] = useState(g0)
  const [allergens, setAllergens] = useState(a0)
  const [msg, setMsg] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => { api.lookups().then(setLookups).catch(() => {}) }, [])

  const dirty = !same(goals, saved.goals) || !same(allergens, saved.allergens)

  async function save() {
    setMsg(null)
    setSaving(true)
    try {
      await api.saveClientPreferences(clientId, { goals, allergens })
      setSaved({ goals, allergens })
      setMsg({ type: 'ok', text: 'Sačuvano. Klijent vidi izmene u svom profilu.' })
    } catch (e) {
      setMsg({ type: 'error', text: e.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="card">
      <h3>Ciljevi i alergije</h3>
      <p className="muted">Izmene se odmah primenjuju na preporuke i upozorenja kod klijenta.</p>

      <h4 className="foods__sub">Ciljevi</h4>
      <div className="chips">
        {lookups.goals.map(g => (
          <Chip key={g} label={g} checked={goals.includes(g)} onChange={() => setGoals(toggle(goals, g))} />
        ))}
      </div>

      <h4 className="foods__sub">Alergije i intolerancije</h4>
      <div className="chips">
        {lookups.allergens.map(a => (
          <Chip key={a} label={a} checked={allergens.includes(a)} onChange={() => setAllergens(toggle(allergens, a))} />
        ))}
      </div>

      {msg && <div className={`alert alert--${msg.type} cd__gap`}>{msg.text}</div>}
      <button className="btn cd__gap" disabled={!dirty || saving} onClick={save}>
        {saving ? 'Čuvanje...' : 'Sačuvaj'}
      </button>
    </section>
  )
}