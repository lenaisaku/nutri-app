import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth/AuthContext'
import { useConfirm } from '../components/ConfirmDialog'
import Thumb from '../components/Thumb'
import ImagePicker from '../components/ImagePicker'
import './Nutri.css'
import AudiencePicker from '../components/AudiencePicker'
import AudienceTags from '../components/AudienceTags'

export default function RecipeDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const confirm = useConfirm()
  const nav = useNavigate()
  const [r, setR] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.recipe(id).then(setR).catch(e => setError(e.message))
  }, [id])

  if (error) return <p className="loading">{error}</p>
  if (!r) return <p className="loading">Učitavanje...</p>

  const canEdit = user.role === 'Admin' || (user.role === 'Nutritionist' && r.authorId === user.id)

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

      {r.imageUrl && <img className="recipe__hero" src={r.imageUrl} alt={r.name} />}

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