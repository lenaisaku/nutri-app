import { useEffect, useState } from 'react'
import { api } from '../api'
import { MEAL_TYPES } from '../constants'
import AudienceTags from '../components/AudienceTags'
import AudiencePicker from './AudiencePicker'
import './Suggestions.css'

export default function RecipeQuickAdd({ onAdd }) {
  const [recipes, setRecipes] = useState([])
  const [recipeId, setRecipeId] = useState('')
  const [portions, setPortions] = useState('1')
  const [mealType, setMealType] = useState('lunch')
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.recipes('', false, true, 1, 50).then(r => setRecipes(r.items)).catch(() => {})
  }, [])

  if (recipes.length === 0) return null

  const chosen = recipes.find(r => r.id === recipeId)
  const kcal = chosen ? Math.round(chosen.perServing.calories * Number(portions || 0)) : null

  async function submit(e) {
    e.preventDefault()
    if (!chosen) return
    setMsg(null)
    setBusy(true)
    try {
      const r = await api.recipe(chosen.id)
      for (const ing of r.ingredients) {
        await onAdd({
          foodId: ing.foodId,
          grams: Math.min(5000, Math.max(1, Math.round((ing.grams * Number(portions)) / r.servings))),
          mealType,
          source: `Recept: ${r.name}`.slice(0, 80)
        })
      }
      setMsg({ type: 'ok', text: `Dodato: ${r.name}.` })
      setRecipeId('')
    } catch (err) {
      setMsg({ type: 'error', text: err.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card dash__section" onSubmit={submit}>
      <h3>Dodaj recept</h3>
      <p className="muted">Svi sastojci recepta se upisuju u izabrani obrok. Prikazani su recepti bez tvojih alergena.</p>
      <div className="inline-form sug__form">
        <label className="field">
          <span>Recept</span>
          <select value={recipeId} onChange={e => setRecipeId(e.target.value)} required>
            <option value="">Izaberi recept...</option>
            {recipes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Porcije</span>
          <input type="number" min="0.5" max="20" step="0.5" value={portions} onChange={e => setPortions(e.target.value)} required />
        </label>
        <label className="field">
          <span>Obrok</span>
          <select value={mealType} onChange={e => setMealType(e.target.value)}>
            {MEAL_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </label>
        <button className="btn" type="submit" disabled={busy || !chosen}>{busy ? 'Dodavanje...' : 'Dodaj'}</button>
      </div>
      {kcal !== null && <p className="muted sug__note">≈ {kcal} kcal</p>}
      {msg && <div className={`alert alert--${msg.type} sug__note`}>{msg.text}</div>}
    </form>
  )
}