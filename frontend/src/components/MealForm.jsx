import { useState } from 'react'
import { api } from '../api'
import FoodPicker from './FoodPicker'
import AllergenWarning from './AllergenWarning'
import { MEAL_TYPES } from '../constants'
import './MealForm.css'

export default function MealForm({ onAdd }) {
  const [food, setFood] = useState(null)
  const [check, setCheck] = useState(null)
  const [grams, setGrams] = useState('100')
  const [mealType, setMealType] = useState('breakfast')
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  const kcal = food ? Math.round((food.caloriesPer100g * Number(grams || 0)) / 100) : null
  const conflict = check?.foodId === food?.id && check?.hasConflict

  function selectFood(f) {
    setFood(f)
    setCheck(null)
    api.allergyCheck(f.id).then(setCheck).catch(() => {})
  }

  async function submit(e) {
    e.preventDefault()
    if (!food) return setMsg({ type: 'error', text: 'Izaberi namirnicu.' })
    setMsg(null)
    setBusy(true)
    try {
      await onAdd({ foodId: food.id, grams: Number(grams), mealType })
      setFood(null)
      setCheck(null)
      setGrams('100')
    } catch (err) {
      setMsg({ type: 'error', text: err.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card meal-form" onSubmit={submit}>
      <h3>Dodaj obrok</h3>
      <div className="meal-form__grid">
        <FoodPicker selected={food} onSelect={selectFood} />
        <label className="field">
          <span>Količina (g)</span>
          <input type="number" min="1" max="5000" step="1" required value={grams}
            onChange={e => setGrams(e.target.value)} />
        </label>
        <label className="field">
          <span>Obrok</span>
          <select value={mealType} onChange={e => setMealType(e.target.value)}>
            {MEAL_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </label>
      </div>

      {conflict && <AllergenWarning check={check} onPick={selectFood} />}

      {msg && <div className={`alert alert--${msg.type} meal-form__msg`}>{msg.text}</div>}
      <div className="meal-form__footer">
        <button className={`btn ${conflict ? 'btn--danger' : ''}`} type="submit" disabled={busy}>
          {conflict ? 'Dodaj ipak' : 'Dodaj'}
        </button>
        {kcal !== null && <span className="meal-form__preview">≈ {kcal} kcal</span>}
      </div>
    </form>
  )
}
