import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import Chip from '../components/Chip'
import { useConfirm } from '../components/ConfirmDialog'
import './Foods.css'
import Pagination from '../components/Pagination'
import './Nutri.css'
import ImagePicker from '../components/ImagePicker'
import Thumb from '../components/Thumb'
const PAGE_SIZE = 5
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
  const [file, setFile] = useState(null)
  const [imageUrl, setImageUrl] = useState(null)
  const { user } = useAuth()
  const [foods, setFoods] = useState([])
  const [q, setQ] = useState('')
  const [lookups, setLookups] = useState({ allergens: [], categories: [] })
  const [form, setForm] = useState(empty)
  const [allergens, setAllergens] = useState([])
  const [editId, setEditId] = useState(null)
  const [msg, setMsg] = useState(null)
  const [data, setData] = useState({ items: [], total: 0 })
  const [page, setPage] = useState(1)
  const confirm = useConfirm()

  const load = useCallback(
    () =>
      api.searchFoods(q, page, PAGE_SIZE)
        .then(res => {
          if (res.items.length === 0 && page > 1) setPage(p => p - 1)
          else setData(res)
        })
        .catch(() => setData({ items: [], total: 0 })),
    [q, page]
  )

  useEffect(() => { load() }, [load])
  useEffect(() => { api.lookups().then(setLookups) }, [])

  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }))

  function reset() {
    setEditId(null)
    setFile(null)
    setImageUrl(null)
    setForm(empty)
    setAllergens([])
  }

  async function startEdit(food) {
    setMsg(null)
    try {
      const d = await api.getFood(food.id)
      setForm({
        name: d.name,
        kcal: d.caloriesPer100g,
        category: d.category ?? '',
        protein: d.protein,
        carbs: d.carbs,
        fat: d.fat,
        fiber: d.fiber,
      })
      setAllergens(d.allergens)
      setImageUrl(d.imageUrl ?? null);
      setFile(null)
      setEditId(food.id)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setMsg({ type: 'error', text: err.message })
    }
  }

  async function submit(e) {
    e.preventDefault()
    setMsg(null)
    const payload = {
      name: form.name,
      caloriesPer100g: num(form.kcal),
      category: form.category || null,
      protein: num(form.protein),
      carbs: num(form.carbs),
      fat: num(form.fat),
      fiber: num(form.fiber),
      allergens,
    }
    try {
      let foodId = editId
      if (editId) await api.updateFood(editId, payload)
      else foodId = (await api.createFood(payload)).id
      if (file) await api.uploadFoodImage(foodId, file)
      //else await api.createFood(payload)
      setMsg({ type: 'ok', text: editId ? 'Namirnica je izmenjena.' : 'Namirnica je dodata.' })
      reset()
      load()
    } catch (err) {
      setMsg({ type: 'error', text: err.message })
    }
  }

  async function remove(food) {
    const ok = await confirm({
      title: 'Brisanje namirnice',
      message: `Namirnica "${food.name}" biće obrisana iz baze.`,
      confirmText: 'Obriši',
      danger: true,
    })
    if (!ok) return
    try {
      await api.deleteFood(food.id)
      if (editId === food.id) reset()
      load()
    } catch (err) {
      setMsg({ type: 'error', text: err.message })
    }
  }

  return (
    <>
      <h1>Namirnice</h1>
      <p className="page__subtitle">Dodaj novu namirnicu, izmeni ili pretraži postojeće.</p>

      <form className="card foods__form" onSubmit={submit}>
        <h3>{editId ? 'Izmena namirnice' : 'Nova namirnica'}</h3>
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
          <div className="field">
            <span>Slika namirnice</span>
            <ImagePicker url={imageUrl} file={file} onChange={setFile} />
          </div>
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
        <div className="foods__buttons">
          <button className="btn" type="submit">{editId ? 'Sačuvaj izmene' : 'Dodaj namirnicu'}</button>
          {editId && <button className="btn btn--ghost" type="button" onClick={reset}>Otkaži izmenu</button>}
        </div>
      </form>

      <section className="card">
        <div className="foods__top">
          <h3>Lista namirnica</h3>
          <input className="foods__search" placeholder="Pretraga..." value={q}
            onChange={e => { setQ(e.target.value); setPage(1) }} />
        </div>

        {data.items.length === 0 ? (
          <p className="empty">Nema rezultata.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th></th><th>Naziv</th><th>kcal / 100 g</th><th></th></tr>
              </thead>
              <tbody>
                {data.items.map(f => (
                  <tr key={f.id}>
                    <td><Thumb src={f.imageUrl} alt={f.name} /></td>
                    <td>{f.name}</td>
                    <td>{f.caloriesPer100g}</td>
                    <td>
                      <div className="row-actions">
                        <button className="btn btn--ghost btn--sm" onClick={() => startEdit(f)}>Izmeni</button>
                        <Link className="btn btn--ghost btn--sm link-btn" to={`/foods/${f.id}/similar`}>Slične</Link>
                        {user.role === 'Admin' && (
                          <button className="btn btn--danger btn--sm" onClick={() => remove(f)}>Obriši</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />
      </section>
    </>
  )
}