import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth/AuthContext'
import Logo from '../components/Logo'
import './AuthPages.css'

export default function ConfirmEmail() {
  const [params] = useSearchParams()
  const { setUser } = useAuth()
  const [state, setState] = useState({ status: 'loading', text: '' })
  const called = useRef(false)

  useEffect(() => {
    if (called.current) return
    called.current = true
    const token = params.get('token')
    if (!token) return setState({ status: 'error', text: 'Link nije ispravan.' })

    api.confirmEmail(token)
      .then(() => {
        setState({ status: 'ok', text: 'Email adresa je uspešno promenjena.' })
        api.me().then(setUser).catch(() => {})   // osvezi prikaz ako je korisnik prijavljen
      })
      .catch(err => setState({ status: 'error', text: err.message }))
  }, [params, setUser])

  return (
    <div className="simple">
      <div className="simple__card">
        <Logo />
        <h1>Potvrda emaila</h1>
        {state.status === 'loading' ? <p>Provera...</p> : <div className={`alert alert--${state.status}`}>{state.text}</div>}
        <Link className="link" to="/">← Nazad na aplikaciju</Link>
      </div>
    </div>
  )
}