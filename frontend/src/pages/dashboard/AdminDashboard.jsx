import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api'

export default function AdminDashboard({ user }) {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    api.adminStats().then(setStats).catch(() => setStats(null))
  }, [])

  const cards = [
    { label: 'Korisnika', value: stats?.users },
    { label: 'Nutricionista', value: stats?.nutritionists },
    { label: 'Zahtevi na čekanju', value: stats?.pending },
    { label: 'Blokiranih', value: stats?.blocked },
    { label: 'Namirnica', value: stats?.foods },
  ]

  return (
    <>
      <h1>Zdravo, {user.name}</h1>
      <p className="page__subtitle">Administratorski panel.</p>

      <section className="grid grid--stats dash__section">
        {cards.map(c => (
          <div className="card stat" key={c.label}>
            <span className="stat__label">{c.label}</span>
            <span className="stat__value">{c.value ?? '-'}</span>
          </div>
        ))}
      </section>

      {stats?.pending > 0 && (
        <div className="alert alert--ok dash__section">
          Imaš {stats.pending} {stats.pending === 1 ? 'zahtev' : 'zahteva'} nutricionista na čekanju.{' '}
          <Link to="/users">Pregledaj</Link>
        </div>
      )}

      <div className="grid grid--2">
        <section className="card">
          <h3>Korisnici i uloge</h3>
          <p className="empty dash__text">Pretraga, uloge, odobravanje, blokiranje i brisanje naloga.</p>
          <Link className="btn dash__btn" to="/users">Upravljaj korisnicima</Link>
        </section>
        <section className="card">
          <h3>Namirnice</h3>
          <p className="empty dash__text">Dodavanje, izmena i brisanje namirnica.</p>
          <Link className="btn dash__btn" to="/foods">Upravljaj namirnicama</Link>
        </section>
        <section className="card">
          <h3>Šifarnici</h3>
          <p className="empty dash__text">Alergeni, ciljevi i kategorije.</p>
          <Link className="btn dash__btn" to="/codebooks">Upravljaj šifarnicima</Link>
        </section>
        <section className="card">
          <h3>Dnevnik akcija</h3>
          <p className="empty dash__text">Ko je i kada šta menjao.</p>
          <Link className="btn dash__btn" to="/audit">Pogledaj dnevnik</Link>
        </section>
      </div>
    </>
  )
}