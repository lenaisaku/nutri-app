import { Link } from 'react-router-dom'
import './CalorieProgress.css'

export default function CalorieProgress({ eaten, goal }) {
  if (!goal) {
    return (
      <section className="card dash__section">
        <h3>Dnevni cilj</h3>
        <p className="empty">Nemaš postavljen dnevni cilj. <Link to="/profile">Postavi ga u profilu</Link>.</p>
      </section>
    )
  }

  const pct = Math.min((eaten / goal) * 100, 100)
  const over = eaten > goal

  return (
    <section className="card dash__section">
      <div className="cprog__head">
        <h3>Dnevni cilj</h3>
        <span className={`badge ${over ? 'badge--red' : ''}`}>
          {Math.round(eaten)} / {goal} kcal
        </span>
      </div>
      <div className="cprog__bar">
        <div className={`cprog__fill ${over ? 'cprog__fill--over' : ''}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="cprog__note">
        {over ? `Prekoračeno za ${Math.round(eaten - goal)} kcal.` : `Preostalo još ${Math.round(goal - eaten)} kcal.`}
      </p>
    </section>
  )
}
