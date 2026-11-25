import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { ROLE_LABELS, STAFF_ROLES, TRACKING_ROLES } from '../constants'
import Logo from './Logo'
import Avatar from './Avatar'
import NotificationBell from './NotificationBell'
import ChatBadge from './ChatBadge'
import './Navbar.css'

export default function Navbar() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    const close = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const isStaff = STAFF_ROLES.includes(user.role)

  return (
    <header className="navbar">
      <div className="navbar__left">
        <button
          className="navbar__burger"
          aria-label="Meni"
          aria-expanded={menu}
          onClick={() => setMenu(m => !m)}
        >
          <span /><span /><span />
        </button>
        <Link to="/"><Logo /></Link>
        <nav className={`navbar__links ${menu ? 'navbar__links--open' : ''}`} onClick={() => setMenu(false)}>
          <NavLink to="/" end>Početna</NavLink>
          {TRACKING_ROLES.includes(user.role) && (
            <>
              <NavLink to="/meals">Dnevnik</NavLink>
              <NavLink to="/weekly">Nedelja</NavLink>
            </>
          )}
          {(user.role === 'User' || user.role === 'Nutritionist') && (
  <NavLink to="/chat">Poruke <ChatBadge /></NavLink>
)}
          {isStaff && <NavLink to="/foods">Namirnice</NavLink>}
          {isStaff && <NavLink to="/codebooks">Šifarnici</NavLink>}
          {user.role === 'Admin' && (
            <>
              <NavLink to="/users">Korisnici</NavLink>
              <NavLink to="/system">Sistem</NavLink>
              <NavLink to="/audit">Dnevnik akcija</NavLink>
            </>
          )}

          <NavLink to="/recipes">Recepti</NavLink>
          {user.role === 'Nutritionist' && (
            <>
              <NavLink to="/clients">Klijenti</NavLink>
              <NavLink to="/plans">Planovi</NavLink>
            </>
          )}
          {user.role === 'User' && (
            <>
              <NavLink to="/advisor">Nutricionista</NavLink>
              <NavLink to="/my-plans">Moj plan</NavLink>
            </>
          )}
        </nav>
      </div>
      <div className='navbar__actions'>
        <NotificationBell></NotificationBell>
        <div className="navbar__profile" ref={ref}>
          <button className="navbar__trigger" onClick={() => setOpen(o => !o)}>
            <Avatar user={user} />
            <span className="navbar__name">{user.name}</span>
            <span className="navbar__caret">▾</span>
          </button>

          {open && (
            <div className="dropdown">
              <div className="dropdown__head">
                <strong>{user.name}</strong>
                <span>{user.email}</span>
                <span className="badge">{ROLE_LABELS[user.role]}</span>
              </div>
              <Link to="/profile" onClick={() => setOpen(false)}>Podešavanje profila</Link>
              <button onClick={logout}>Odjava</button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}