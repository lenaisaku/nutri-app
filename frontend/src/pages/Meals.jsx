import { useEffect, useState } from 'react'
import { api } from '../api'
import { useDay } from '../hooks/useDay'
import { addDays, formatLong, todayISO } from '../utils/date'
import StatsGrid from '../components/StatsGrid'
import CalorieProgress from '../components/CalorieProgress'
import MealForm from '../components/MealForm'
import MealList from '../components/MealList'
import PlanSuggestions from '../components/PlanSuggestions'
import RecipeQuickAdd from '../components/RecipeQuickAdd'
import './Meals.css'

export default function Meals() {
  const today = todayISO()
  const [date, setDate] = useState(today)
  const [goal, setGoal] = useState(null)
  const { day, loading, add, remove } = useDay(date)

  useEffect(() => {
    api.getProfile().then(p => setGoal(p.dailyCalorieGoal)).catch(() => {})
  }, [])

  return (
    <>
      <h1>Dnevnik ishrane</h1>
      <p className="page__subtitle">Unesi obroke i prati dnevni unos kalorija i makronutrijenata.</p>

      <div className="meals-nav dash__section">
        <button className="btn btn--ghost btn--sm" onClick={() => setDate(addDays(date, -1))}>←</button>
        <input type="date" value={date} max={today} onChange={e => e.target.value && setDate(e.target.value)} />
        <button className="btn btn--ghost btn--sm" disabled={date >= today} onClick={() => setDate(addDays(date, 1))}>→</button>
        {date !== today && <button className="btn btn--ghost btn--sm" onClick={() => setDate(today)}>Danas</button>}
        <span className="meals-nav__label">{formatLong(date)}</span>
      </div>

      <StatsGrid totals={day.totals} />
      <CalorieProgress eaten={day.totals.calories} goal={goal} />

      <PlanSuggestions date={date} meals={day.meals} onAdd={add} />
<RecipeQuickAdd onAdd={add} />

      <MealForm onAdd={add} />

      <section className="card">
        <h3>Obroci</h3>
        {loading ? <p className="empty">Učitavanje...</p> : <MealList meals={day.meals} onRemove={remove} />}
      </section>
    </>
  )
}
