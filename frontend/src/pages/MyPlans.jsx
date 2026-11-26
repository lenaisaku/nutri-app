import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import PlanView from '../components/PlanView'
import './Nutri.css'
import AudiencePicker from '../components/AudiencePicker'
import AudienceTags from '../components/AudienceTags'

export default function MyPlans() {
  const [plans, setPlans] = useState(null)

  useEffect(() => {
    api.myPlans().then(setPlans).catch(() => setPlans([]))
  }, [])

  if (!plans) return <p className="loading">Učitavanje...</p>

  return (
    <>
      <h1>Moj plan ishrane</h1>
      <p className="page__subtitle">Planovi koje ti je dodelio nutricionista.</p>

      {plans.length === 0 ? (
        <section className="card">
          <p className="empty">
            Još nemaš dodeljen plan. <Link to="/advisor">Izaberi nutricionistu</Link>.
          </p>
        </section>
      ) : (
        <div className="stack">
          {plans.map(p => (
            <section className="card" key={p.id}>
              <h3>{p.name}</h3>
              <p className="muted">Autor: {p.authorName}{p.notes ? ` · ${p.notes}` : ''}</p>
              <AudienceTags goals={p.goals} safeFor={p.safeFor} />
              <PlanView plan={p} />
            </section>
          ))}
        </div>
      )}
    </>
  )
}