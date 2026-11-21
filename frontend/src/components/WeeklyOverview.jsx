import { weekdayShort, formatShort } from '../utils/date'
import './WeeklyOverview.css'

export default function WeeklyOverview({ days, today, goal }) {
  if (days.length === 0) return <p className="empty">Nema podataka za ovu nedelju.</p>

  const maxCal = Math.max(goal ?? 0, ...days.map(d => d.totals.calories), 1)
  const tracked = days.filter(d => d.count > 0)
  const sum = key => days.reduce((s, d) => s + d.totals[key], 0)
  const avg = tracked.length ? Math.round(sum('calories') / tracked.length) : 0

  return (
    <>
      <div className="week__summary grid grid--stats">
        <div className="stat"><span className="stat__label">Ukupno kalorija</span>
          <span className="stat__value">{Math.round(sum('calories'))} <small>kcal</small></span></div>
        <div className="stat"><span className="stat__label">Prosek po danu</span>
          <span className="stat__value">{avg} <small>kcal</small></span></div>
        <div className="stat"><span className="stat__label">Dana sa unosom</span>
          <span className="stat__value">{tracked.length} <small>/ 7</small></span></div>
      </div>

      <div className="week__chart">
        {goal && (
          <div className="week__goal" style={{ bottom: `calc(var(--label-h) + ${goal / maxCal} * var(--plot-h))` }}
            title={`Cilj: ${goal} kcal`} />
        )}
        {days.map(d => (
          <div className={`week__col ${d.date === today ? 'week__col--today' : ''}`} key={d.date}>
            <div className="week__track">
              <span className="week__val">{Math.round(d.totals.calories)}</span>
              <div className="week__bar" style={{ height: `${(d.totals.calories / maxCal) * 100}%` }} />
            </div>
            <span className="week__day">{weekdayShort(d.date)}</span>
          </div>
        ))}
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Dan</th><th>kcal</th><th>Proteini</th><th>Ugljeni h.</th><th>Masti</th><th>Unosa</th></tr>
          </thead>
          <tbody>
            {days.map(d => (
              <tr key={d.date}>
                <td>{weekdayShort(d.date)} {formatShort(d.date)}</td>
                <td>{Math.round(d.totals.calories)}</td>
                <td>{Math.round(d.totals.protein)} g</td>
                <td>{Math.round(d.totals.carbs)} g</td>
                <td>{Math.round(d.totals.fat)} g</td>
                <td>{d.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
