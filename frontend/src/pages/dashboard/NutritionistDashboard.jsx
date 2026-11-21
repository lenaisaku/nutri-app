import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api'

export default function NutritionistDashboard({ user }) {
  const [pending, setPending] = useState(0)
  const [clients, setClients] = useState(0)
  const [plans, setPlans] = useState(0)
  const [recipes, setRecipes] = useState(0)

  useEffect(() => {
    api.clients('pending').then(l => setPending(l.length)).catch(() => {})
    api.clients('active').then(l => setClients(l.length)).catch(() => {})
    api.plans().then(l => setPlans(l.length)).catch(() => {})
    api.recipes('', true, false, 1, 1).then(r => setRecipes(r.total)).catch(() => {})
  }, [])

  const cards = [
    { label: 'Klijenata', value: clients },
    { label: 'Zahtevi na čekanju', value: pending },
    { label: 'Planova', value: plans },
    { label: 'Mojih recepata', value: recipes },
  ]

  return (
    <>
      <h1>Zdravo, {user.name}</h1>
      <p className="page__subtitle">Nutricionistički panel.</p>

      <section className="grid grid--stats dash__section">
        {cards.map(c => (
          <div className="card stat" key={c.label}>
            <span className="stat__label">{c.label}</span>
            <span className="stat__value">{c.value}</span>
          </div>
        ))}
      </section>

      {pending > 0 && (
        <div className="alert alert--ok dash__section">
          Imaš {pending} {pending === 1 ? 'zahtev' : 'zahteva'} za saradnju. <Link to="/clients">Pregledaj</Link>
        </div>
      )}

      <div className="grid grid--2">
        <section className="card">
          <h3>Klijenti i planovi</h3>
          <p className="empty dash__text">Pregled klijenata, njihove statistike i planova ishrane.</p>
          <Link className="btn dash__btn" to="/clients">Klijenti</Link>{' '}
          <Link className="btn btn--ghost dash__btn" to="/plans">Planovi</Link>
        </section>
        <section className="card">
          <h3>Namirnice i recepti</h3>
          <p className="empty dash__text">Dodaj namirnice, poveži slične i napravi recepte.</p>
          <Link className="btn dash__btn" to="/foods">Namirnice</Link>{' '}
          <Link className="btn btn--ghost dash__btn" to="/recipes">Recepti</Link>
        </section>
      </div>
    </>
  )
}