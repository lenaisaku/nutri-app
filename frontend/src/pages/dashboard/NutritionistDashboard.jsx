import { Link } from 'react-router-dom'

export default function NutritionistDashboard({ user }) {
  return (
    <>
      <h1>Zdravo, {user.name}</h1>
      <p className="page__subtitle">Nutricionistički panel.</p>

      <div className="grid grid--2">
        <section className="card">
          <h3>Namirnice</h3>
          <p className="empty dash__text">Dodaj nove namirnice sa nutrijentima i alergenima.</p>
          <Link className="btn dash__btn" to="/foods">Upravljaj namirnicama</Link>
        </section>
        <section className="card">
          <h3>Recepti i planovi ishrane</h3>
          <p className="empty">Uskoro.</p>
        </section>
      </div>
    </>
  )
}