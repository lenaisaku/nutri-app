import { useEffect, useState } from 'react'
import { api } from '../api'
import { addDays, formatShort, todayISO, weekStartISO } from '../utils/date'
import WeeklyOverview from '../components/WeeklyOverview'
import '../pages/Meals.css'

export default function WeeklyPage() {
  const today = todayISO()
  const [start, setStart] = useState(weekStartISO(today))
  const [week, setWeek] = useState([])
  const [goal, setGoal] = useState(null)

  useEffect(() => {
    api.getWeek(start).then(setWeek).catch(() => setWeek([]))
  }, [start])

  useEffect(() => {
    api.getProfile().then(p => setGoal(p.dailyCalorieGoal)).catch(() => {})
  }, [])

  const isCurrent = start === weekStartISO(today)

  return (
    <>
      <h1>Nedeljni pregled</h1>
      <p className="page__subtitle">Statistika unosa kalorija i makronutrijenata po danima.</p>

      <div className="meals-nav dash__section">
        <button className="btn btn--ghost btn--sm" onClick={() => setStart(addDays(start, -7))}>←</button>
        <span className="meals-nav__label">{formatShort(start)} – {formatShort(addDays(start, 6))}</span>
        <button className="btn btn--ghost btn--sm" disabled={isCurrent} onClick={() => setStart(addDays(start, 7))}>→</button>
        {!isCurrent && <button className="btn btn--ghost btn--sm" onClick={() => setStart(weekStartISO(today))}>Ova nedelja</button>}
      </div>

      <section className="card dash__section">
        <WeeklyOverview days={week} today={today} goal={goal} />
      </section>
    </>
  )
}
