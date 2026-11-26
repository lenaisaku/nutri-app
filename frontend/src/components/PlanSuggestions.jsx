import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { DAY_NAMES, MEAL_TYPES } from '../constants'
import { parseISO } from '../utils/date'
import './Suggestions.css'
import AudiencePicker from './AudiencePicker'
import AudienceTags from '../components/AudienceTags'

export default function PlanSuggestions({ date, meals = [], onAdd }) {
  const [plans, setPlans] = useState(null)
  const [idx, setIdx] = useState(0)
  const [busy, setBusy] = useState(null)
  const [doneRecipes, setDoneRecipes] = useState({})
  const [error, setError] = useState('')

  useEffect(() => { api.myPlans().then(setPlans).catch(() => setPlans([])) }, [])
  if (!plans || plans.length === 0) return null

  const plan = plans[Math.min(idx, plans.length - 1)]
  const dow = ((parseISO(date).getDay() + 6) % 7) + 1          // 1 = ponedeljak
  const items = plan.items.filter(i => i.day === dow)

  const keyOf = i => `${date}|${i.mealType}|${i.foodId ?? i.recipeId}`
 const isDone = i => i.foodId
  ? meals.some(m => m.foodId === i.foodId && m.mealType === i.mealType)
  : !!doneRecipes[keyOf(i)] || meals.some(m => m.source === `Recept: ${i.name}` && m.mealType === i.mealType)

  async function add(i) {
    setBusy(keyOf(i))
    setError('')
    try {
      if (i.foodId) {
        await onAdd({
          foodId: i.foodId,
          grams: Math.max(1, Math.round(i.amount)),
          mealType: i.mealType,
          source: `Plan: ${plan.name}`,
        })
      } else {
        const r = await api.recipe(i.recipeId)
        for (const ing of r.ingredients) {
          await onAdd({
            foodId: ing.foodId,
            grams: Math.min(5000, Math.max(1, Math.round((ing.grams * i.amount) / r.servings))),
            mealType: i.mealType,
            source: `Recept: ${r.name}`,
          })
        }
        setDoneRecipes(d => ({ ...d, [keyOf(i)]: true }))
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="card dash__section sug">
      <div className="sug__head">
        <div>
          <h3>Preporučeno za danas</h3>
          <p className="muted">Plan „{plan.name}“ · {DAY_NAMES[dow - 1]}</p>
        </div>
        {plans.length > 1 && (
          <select className="sug__select" value={idx} onChange={e => setIdx(Number(e.target.value))}>
            {plans.map((p, n) => <option key={p.id} value={n}>{p.name}</option>)}
          </select>
        )}
      </div>

      {plan.notes && <p className="muted sug__note">{plan.notes}</p>}
      <AudienceTags goals={plan.goals} safeFor={plan.safeFor} />
      {error && <div className="alert alert--error">{error}</div>}

      {items.length === 0 ? (
        <p className="empty">Plan nema stavki za ovaj dan.</p>
      ) : (
        MEAL_TYPES.map(t => {
          const list = items.filter(i => i.mealType === t.value)
          if (list.length === 0) return null
          return (
            <div key={t.value} className="sug__group">
              <strong className="sug__type">{t.label}</strong>
              <ul className="list">
                {list.map(i => (
                  <li key={keyOf(i)}>
                    <span>
                      {i.name} <small className="muted">{i.amount} {i.unit} · {i.calories} kcal</small>
                      {i.recipeId && <span className="badge sug__tag">recept</span>}
                    </span>
                    {onAdd && (
                      isDone(i)
                        ? <span className="badge">Uneto</span>
                        : <button className="btn btn--sm" disabled={busy === keyOf(i)} onClick={() => add(i)}>
                          {busy === keyOf(i) ? '...' : 'Dodaj'}
                        </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )
        })
      )}

      {!onAdd && <Link className="btn btn--ghost btn--sm link-btn" to="/meals">Dodaj u dnevnik</Link>}
    </section>
  )
}