import { api } from '../api'
import Logo from '../components/Logo'
import './Home.css'

const stats = [
  { label: 'Kalorije', value: 0, unit: 'kcal' },
  { label: 'Proteini', value: 0, unit: 'g' },
  { label: 'Ugljeni hidrati', value: 0, unit: 'g' },
  { label: 'Masti', value: 0, unit: 'g' },
]

export default function Home({ user, onLogout }) {
  async function logout() {
    await api.logout()
    onLogout()
  }

  return (
    <div className="home">
      <header className="navbar">
        <Logo />
        <div className="navbar__right">
          <span className="navbar__user">{user.name}</span>
          <button className="btn btn--ghost" onClick={logout}>Odjava</button>
        </div>
      </header>

      <main className="home__content">
        <h1>Zdravo, {user.name}</h1>
        <p className="home__subtitle">Evo pregleda tvog današnjeg dana.</p>

        <section className="stats">
          {stats.map(s => (
            <div className="card stat" key={s.label}>
              <span className="stat__label">{s.label}</span>
              <span className="stat__value">{s.value} <small>{s.unit}</small></span>
            </div>
          ))}
        </section>

        <div className="home__grid">
          <section className="card">
            <h3>Današnji obroci</h3>
            <p className="empty">Još nema unosa.</p>
          </section>
          <section className="card">
            <h3>Preporuke za tebe</h3>
            <p className="empty">Uskoro.</p>
          </section>
        </div>
      </main>
    </div>
  )
}