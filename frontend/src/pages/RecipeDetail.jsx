import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth/AuthContext'
import { useConfirm } from '../components/ConfirmDialog'
import './Nutri.css'
import AudienceTags from '../components/AudienceTags'
import { MEAL_TYPES } from '../constants'
import { todayISO } from '../utils/date'

export default function RecipeDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const confirm = useConfirm()
  const nav = useNavigate()
  const [r, setR] = useState(null)
  const [error, setError] = useState('')
  const [portions, setPortions] = useState('1')
  const [mealType, setMealType] = useState('lunch')
  const [adding, setAdding] = useState(false)
  const [addMessage, setAddMessage] = useState('')

  useEffect(() => {
    api.recipe(id).then(setR).catch(e => setError(e.message))
  }, [id])

  if (error) return <p className="loading">{error}</p>
  if (!r) return <p className="loading">Učitavanje...</p>

  const canEdit = user.role === 'Admin' || (user.role === 'Nutritionist' && r.authorId === user.id)

  async function addToDiary() {
    setAdding(true); setAddMessage('')
    try {
      const count = Number(portions)
      if (!Number.isFinite(count) || count <= 0) throw new Error('Unesi ispravan broj porcija.')
      for (const ingredient of r.ingredients) {
        await api.addMeal({ foodId: ingredient.foodId, grams: Math.min(5000, Math.max(1, Math.round(ingredient.grams * count / r.servings))), mealType, date: todayISO(), source: `Recept: ${r.name}`.slice(0, 80) })
      }
      setAddMessage('Sastojci recepta su dodati u današnji dnevnik ishrane.')
    } catch (e) { setAddMessage(e.message) }
    finally { setAdding(false) }
  }

  async function remove() {
    const ok = await confirm({
      title: 'Brisanje recepta',
      message: `Recept "${r.name}" biće trajno obrisan.`,
      confirmText: 'Obriši',
      danger: true,
    })
    if (!ok) return
    try {
      await api.deleteRecipe(id)
      nav('/recipes')
    } catch (e) {
      setError(e.message)
    }
  }

  const nut = [
    ['Kalorije', r.perServing.calories, 'kcal'],
    ['Proteini', r.perServing.protein, 'g'],
    ['Ugljeni hidrati', r.perServing.carbs, 'g'],
    ['Masti', r.perServing.fat, 'g'],
  ]

  return (
    <>
      <Link to="/recipes" className="back">← Nazad na recepte</Link>
      <div className="page-top">
        <div>
          <h1>{r.name}</h1>
          <AudienceTags goals={r.goals} safeFor={r.safeFor} />
          <p className="page__subtitle">Autor: {r.authorName} · {r.servings} {r.servings === 1 ? 'porcija' : 'porcija'}</p>
        </div>
        {canEdit && (
          <div className="inline-form">
            <Link className="btn btn--ghost link-btn" to={`/recipes/${id}/edit`}>Izmeni</Link>
            <button className="btn btn--outline-danger" onClick={remove}>Obriši</button>
          </div>
        )}
      </div>

      {r.containsMyAllergens && (
        <div className="alert alert--error">Ovaj recept sadrži alergen na koji si alergična/alergičan.</div>
      )}

      {(r.image || r.imageUrl) && <img className="recipe__hero" src={r.image || r.imageUrl} alt={r.name} />}

      {user.role === 'User' && (
        <section className="card recipe__quick-add">
          <h3>Dodaj recept u dnevnik</h3>
          <div className="inline-form">
            <label className="field"><span>Porcije</span><input type="number" min="0.5" max="20" step="0.5" value={portions} onChange={e => setPortions(e.target.value)} /></label>
            <label className="field"><span>Obrok</span><select value={mealType} onChange={e => setMealType(e.target.value)}>{MEAL_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></label>
            <button className="btn" onClick={addToDiary} disabled={adding}>{adding ? 'Dodavanje...' : 'Dodaj u dnevnik'}</button>
          </div>
          {addMessage && <p className="muted">{addMessage}</p>}
        </section>
      )}

      <div className="stack">
        {r.description && <section className="card"><p>{r.description}</p></section>}

        <section className="grid grid--stats">
          {nut.map(([label, value, unit]) => (
            <div className="card stat" key={label}>
              <span className="stat__label">{label} (po porciji)</span>
              <span className="stat__value">{Math.round(value)} <small>{unit}</small></span>
            </div>
          ))}
        </section>

        <div className="grid grid--2">
          <section className="card">
            <h3>Sastojci</h3>
            <ul className="list">
              {r.ingredients.map(i => (
                <li key={i.foodId}>
                  <span>{i.name} <small className="muted">{i.grams} g</small></span>
                  <span className="muted">{i.calories} kcal</span>
                </li>
              ))}
            </ul>
            <p className="muted">Ukupno za ceo recept: {Math.round(r.total.calories)} kcal.</p>
          </section>

          <section className="card">
            <h3>Alergeni</h3>
            {r.allergens.length === 0
              ? <p className="empty">Nema poznatih alergena.</p>
              : <div className="chips">{r.allergens.map(a => <span key={a} className="badge badge--warn">{a}</span>)}</div>}
            {r.instructions && (
              <>
                <h3 className="recipe__sub">Priprema</h3>
                <p className="recipe__text">{r.instructions}</p>
              </>
            )}
          </section>
        </div>
      </div>
    </>
  )
}