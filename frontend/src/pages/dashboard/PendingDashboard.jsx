import { Link } from 'react-router-dom'
import { api } from '../../api'
import { useAuth } from '../../auth/AuthContext'

export default function PendingDashboard({ user }) {
  const { setUser } = useAuth()

  return (
    <>
      <h1>Zdravo, {user.name}</h1>
      <p className="page__subtitle">Tvoj nalog nutricioniste čeka odobrenje administratora.</p>

      <section className="card">
        <h3>Šta sada?</h3>
        <p className="empty dash__text">
          Dok administrator ne proveri tvoje kvalifikacije, možeš da podesiš profil. Pristup
          namirnicama i ostalim alatima otvara se nakon odobrenja.
        </p>
        <Link className="btn dash__btn" to="/profile">Podesi profil</Link>{' '}
        <button className="btn btn--ghost" onClick={() => api.me().then(setUser)}>Proveri status</button>
      </section>
    </>
  )
}