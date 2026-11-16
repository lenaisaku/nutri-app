import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth/AuthContext'
import Chip from '../components/Chip'
import './Foods.css'

const empty = { name: '', kcal: '', category: '', protein: '', carbs: '', fat: '', fiber: '' }
const NUTRIENTS = [
  { key: 'protein', label: 'Proteini (g)' },
  { key: 'carbs', label: 'Ugljeni hidrati (g)' },
  { key: 'fat', label: 'Masti (g)' },
  { key: 'fiber', label: 'Vlakna (g)' },
]
const num = v => (v === '' ? 0 : Number(v))
const toggle = (list, name) => (list.includes(name) ? list.filter(x => x !== name) : [...list, name])

export default function Foods() {
  const { user } = useAuth()
  const [foods, setFoods] = useState([])
  const [q, setQ] = useState('')
  const [lookups, setLookups] = useState({ allergens: [], categories: [] })
  const [form, setForm] = useState(empty)
  const [allergens, setAllergens] = useState([])
  const [msg, setMsg] = useState(null)

  const load = useCallback(
    () => api.searchFoods(q).then(setFoods).catch(() => setFoods([])),
    [q]
  )

  useEffect(() => { load() }, [load])
  useEffect(() => { api.lookups().then(setLookups) }, [])

  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setMsg(null)
    try {
      await api.createFood({
        name: form.name,
        caloriesPer100g: num(form.kcal),
        category: form.category || null,
        protein: num(form.protein),
        carbs: num(form.carbs),
        fat: num(form.fat),
        fiber: num(form.fiber),
        allergens,
      })
      setForm(empty)
      setAllergens([])
      setMsg({ type: 'ok', text: 'Namirnica je dodata.' })
      load()
    } catch (err) {
      setMsg({ type: 'error', text: err.message })
    }
  }

  async function remove(food) {
    if (!window.confirm(`Obrisati "${food.name}"?`)) return
    try {
      await api.deleteFood(food.id)
      load()
    } catch (err) {
      setMsg({ type: 'error', text: err.message })
    }
  }

  return (
    <>
      <h1>Namirnice</h1>
      <p className="page__subtitle">Dodaj novu namirnicu ili pretraži postojeće.</p>

      <form className="card foods__form" onSubmit={submit}>
        <h3>Nova namirnica</h3>
        <div className="grid grid--2">
          <label className="field">
            <span>Naziv</span>
            <input value={form.name} onChange={set('name')} required minLength={2} />
          </label>
          <label className="field">
            <span>Kalorije na 100 g</span>
            <input type="number" min="0" max="1000" step="0.1" value={form.kcal} onChange={set('kcal')} required />
          </label>
          <label className="field">
            <span>Kategorija</span>
            <select value={form.category} onChange={set('category')}>
              <option value="">Bez kategorije</option>
              {lookups.categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          {NUTRIENTS.map(n => (
            <label className="field" key={n.key}>
              <span>{n.label}</span>
              <input type="number" min="0" max="100" step="0.1" value={form[n.key]} onChange={set(n.key)} />
            </label>
          ))}
        </div>

        <h4 className="foods__sub">Alergeni</h4>
        <div className="chips">
          {lookups.allergens.map(a => (
            <Chip key={a} label={a} checked={allergens.includes(a)} onChange={() => setAllergens(toggle(allergens, a))} />
          ))}
        </div>

        {msg && <div className={`alert alert--${msg.type} foods__msg`}>{msg.text}</div>}
        <button className="btn foods__submit" type="submit">Dodaj namirnicu</button>
      </form>

      <section className="card">
        <div className="foods__top">
          <h3>Lista namirnica</h3>
          <input
            className="foods__search"
            placeholder="Pretraga..."
            value={q}
            onChange={e => setQ(e.target.value)}
          />
        </div>

        {foods.length === 0 ? (
          <p className="empty">Nema rezultata.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Naziv</th>
                  <th>kcal / 100 g</th>
                  {user.role === 'Admin' && <th></th>}
                </tr>
              </thead>
              <tbody>
                {foods.map(f => (
                  <tr key={f.id}>
                    <td>{f.name}</td>
                    <td>{f.caloriesPer100g}</td>
                    {user.role === 'Admin' && (
                      <td className="foods__actions">
                        <button className="btn btn--danger btn--sm" onClick={() => remove(f)}>Obriši</button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}