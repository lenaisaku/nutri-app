import { useState } from 'react'
import { DAY_NAMES, MEAL_TYPES } from '../constants'
import './PlanView.css'

const kcalOf = list => Math.round(list.reduce((s, i) => s + i.calories, 0))

export default function PlanView({ plan }) {
  const [active, setActive] = useState(null)
  const days = [...new Set(plan.items.map(i => i.day))].sort((a, b) => a - b)
  if (days.length === 0) return <p className="empty">Plan nema stavki.</p>

  const current = days.includes(active) ? active : days[0]
  const items = plan.items.filter(i => i.day === current)

  return (
    <div className="plan">
      <div className="plan__tabs">
        {days.map(d => (
          <button
            key={d}
            type="button"
            className={`plan__tab ${d === current ? 'plan__tab--on' : ''}`}
            onClick={() => setActive(d)}
          >
            <span>{DAY_NAMES[d - 1].slice(0, 3)}</span>
            <small>{kcalOf(plan.items.filter(i => i.day === d))} kcal</small>
          </button>
        ))}
      </div>

      <div className="plan__body">
        <div className="plan__title">
          <h4>{DAY_NAMES[current - 1]}</h4>
          <span className="badge">{kcalOf(items)} kcal ukupno</span>
        </div>

        {MEAL_TYPES.map(t => {
          const list = items.filter(i => i.mealType === t.value)
          if (list.length === 0) return null
          return (
            <div className="plan__meal" key={t.value}>
              <div className="plan__meal-head">
                <span className="plan__type">{t.label}</span>
                <span className="muted">{kcalOf(list)} kcal</span>
              </div>
              <ul className="plan__items">
                {list.map((i, idx) => (
                  <li key={idx}>
                    <span className="plan__name">
                      {i.name}
                      {i.recipeId && <span className="badge plan__tag">recept</span>}
                    </span>
                    <span className="muted plan__amount">{i.amount} {i.unit}</span>
                    <span className="plan__kcal">{i.calories} kcal</span>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </div>
  )
}