
    
  
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api'
import { useAuth } from '../../auth/AuthContext'

export default function PendingDashboard({ user }) {
  const { setUser } = useAuth()
  const [checking, setChecking] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function checkStatus() {
    setChecking(true)
    setMessage('')
    setError('')

    try {
      const updatedUser = await api.me()
      setUser(updatedUser)

      if (updatedUser.role === 'PendingNutritionist') {
        setMessage('Tvoj nalog još uvek čeka odobrenje administratora.')
      }
       } catch (err) {
      setError(err.message || 'Nije moguće proveriti status. Pokušaj ponovo.')
    } finally {
      setChecking(false)
    }
  }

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
        <button className="btn btn--ghost" onClick={checkStatus} disabled={checking}>
          {checking ? 'Proveravam...' : 'Proveri status'}
        </button>
        {message && <p className="empty" role="status">{message}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
      </section>
    </>
  )
}

