import { api } from '../api'

export default function Home({ user, onLogout }) {
  async function logout() {
    await api.logout()
    onLogout()
  }

  return (
    <div style={{ maxWidth: 800, margin: '40px auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h2>Zdravo, {user.name}</h2>
        <button onClick={logout}>Odjava</button>
      </header>

      <section>
        <h3>Današnja statistika</h3>
        <p>Kalorije: 0 | Proteini: 0 g | Ugljeni hidrati: 0 g | Masti: 0 g</p>
      </section>
      <section>
        <h3>Današnji obroci</h3>
        <p>Nema unosa.</p>
      </section>
      <section>
        <h3>Preporuke za tebe</h3>
        <p>Uskoro.</p>
      </section>
    </div>
  )
}