import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api'

export default function AdminDashboard({ user }) {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    api.adminStats().then(setStats).catch(() => setStats(null))
  }, [])

  return (
    <>
      <h1>Zdravo, {user.name}</h1>
      <p className="page__subtitle">Administratorski panel.</p>

      <section className="grid grid--stats dash__section">
        <div className="card stat">
          <span className="stat__label">Korisnika</span>
          <span className="stat__value">{stats?.users ?? '-'}</span>
        </div>
        <div className="card stat">
          <span className="stat__label">Namirnica</span>
          <span className="stat__value">{stats?.foods ?? '-'}</span>
        </div>
      </section>

      <div className="grid grid--2">
        <section className="card">
          <h3>Korisnici i uloge</h3>
          <p className="empty dash__text">Pregled korisnika i promena uloga.</p>
          <Link className="btn dash__btn" to="/users">Upravljaj korisnicima</Link>
        </section>
        <section className="card">
          <h3>Namirnice</h3>
          <p className="empty dash__text">Dodavanje i brisanje namirnica.</p>
          <Link className="btn dash__btn" to="/foods">Upravljaj namirnicama</Link>
        </section>
      </div>
    </>
  )
}