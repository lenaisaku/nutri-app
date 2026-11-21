import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import { addDays, formatLong, formatShort, todayISO, weekStartISO } from '../utils/date'
import { MEAL_TYPES } from '../constants'
import PlanView from '../components/PlanView'
import Avatar from '../components/Avatar'
import BmiCard from '../components/BmiCard'
import WeeklyOverview from '../components/WeeklyOverview'
import './Nutri.css'
import './Meals.css'

export default function ClientDetail() {
    const { id } = useParams()
    const today = todayISO()
    const [profile, setProfile] = useState(null)
    const [error, setError] = useState('')
    const [start, setStart] = useState(weekStartISO(today))
    const [week, setWeek] = useState([])
    const [date, setDate] = useState(today)
    const [day, setDay] = useState(null)
    const [assigned, setAssigned] = useState([])
    const [myPlans, setMyPlans] = useState([])
    const [planId, setPlanId] = useState('')
    const [msg, setMsg] = useState(null)
    const [openId, setOpenId] = useState(null)
    const [openPlan, setOpenPlan] = useState(null)

    async function toggle(pid) {
        if (openId === pid) return setOpenId(null)
        setOpenId(pid)
        setOpenPlan(null)
        try {
            setOpenPlan(await api.plan(pid))
        } catch (e) {
            setMsg({ type: 'error', text: e.message })
        }
    }

    useEffect(() => {
        api.clientProfile(id).then(setProfile).catch(e => setError(e.message))
    }, [id])

    useEffect(() => {
        api.clientWeek(id, start).then(setWeek).catch(() => setWeek([]))
    }, [id, start])

    useEffect(() => {
        api.clientDay(id, date).then(setDay).catch(() => setDay(null))
    }, [id, date])

    const loadPlans = useCallback(async () => {
        const [a, all] = await Promise.all([api.clientPlans(id), api.plans()])
        setAssigned(a)
        setMyPlans(all)
    }, [id])

    useEffect(() => { loadPlans().catch(() => { }) }, [loadPlans])

    async function assign() {
        if (!planId) return
        setMsg(null)
        try {
            await api.assignPlan(planId, id)
            setPlanId('')
            await loadPlans()
            setMsg({ type: 'ok', text: 'Plan je dodeljen klijentu.' })
        } catch (e) {
            setMsg({ type: 'error', text: e.message })
        }
    }

    async function unassign(pid) {
        try {
            await api.unassignPlan(pid, id)
            await loadPlans()
        } catch (e) {
            setMsg({ type: 'error', text: e.message })
        }
    }

    if (error) return (
        <>
            <Link to="/clients" className="back">← Klijenti</Link>
            <p className="loading">{error}</p>
        </>
    )
    if (!profile) return <p className="loading">Učitavanje...</p>

    const isCurrent = start === weekStartISO(today)
    const free = myPlans.filter(p => !assigned.some(a => a.id === p.id))

    return (
        <>
            <Link to="/clients" className="back">← Klijenti</Link>

            <div className="grid grid--2">
                <section className="card person">
                    <Avatar user={profile} size="lg" />
                    <div className="person__info">
                        <h3>{profile.name}</h3>
                        <span className="muted">{profile.email}</span>
                        <span className="muted">
                            {[profile.heightCm && `${profile.heightCm} cm`, profile.weightKg && `${profile.weightKg} kg`,
                            profile.dailyCalorieGoal && `cilj ${profile.dailyCalorieGoal} kcal`].filter(Boolean).join(' · ') || 'Nema unetih podataka'}
                        </span>
                    </div>
                </section>
                <BmiCard heightCm={profile.heightCm} weightKg={profile.weightKg} />
            </div>

            <div className="grid grid--2 cd__gap">
                <section className="card">
                    <h3>Ciljevi</h3>
                    {profile.goals.length === 0 ? <p className="empty">Nije izabrao ciljeve.</p>
                        : <div className="chips">{profile.goals.map(g => <span key={g} className="badge">{g}</span>)}</div>}
                </section>
                <section className="card">
                    <h3>Alergije</h3>
                    {profile.allergens.length === 0 ? <p className="empty">Nema prijavljenih alergija.</p>
                        : <div className="chips">{profile.allergens.map(a => <span key={a} className="badge badge--warn">{a}</span>)}</div>}
                </section>
            </div>

            <h2 className="cd__title">Nedeljna statistika</h2>
            <div className="meals-nav dash__section">
                <button className="btn btn--ghost btn--sm" onClick={() => setStart(addDays(start, -7))}>←</button>
                <span className="meals-nav__label">{formatShort(start)} – {formatShort(addDays(start, 6))}</span>
                <button className="btn btn--ghost btn--sm" disabled={isCurrent} onClick={() => setStart(addDays(start, 7))}>→</button>
            </div>
            <section className="card dash__section">
                <WeeklyOverview days={week} today={today} goal={profile.dailyCalorieGoal} />
            </section>

            <h2 className="cd__title">Dnevni unosi</h2>
            <div className="meals-nav dash__section">
                <input type="date" value={date} max={today} onChange={e => e.target.value && setDate(e.target.value)} />
                <span className="meals-nav__label">{formatLong(date)}</span>
            </div>
            <section className="card">
                {!day || day.meals.length === 0 ? (
                    <p className="empty">Nema unosa za ovaj dan.</p>
                ) : (
                    <>
                        {MEAL_TYPES.map(t => {
                            const items = day.meals.filter(m => m.mealType === t.value)
                            if (items.length === 0) return null
                            return (
                                <div key={t.value} className="meals__group">
                                    <div className="meals__head">
                                        <strong>{t.label}</strong>
                                        <span className="badge">{Math.round(items.reduce((s, m) => s + m.calories, 0))} kcal</span>
                                    </div>
                                    <ul className="list">
                                        {items.map(m => (
                                            <li key={m.id}>
                                                <span>{m.name} <small className="muted">{m.grams} g</small></span>
                                                <span>{Math.round(m.calories)} kcal</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )
                        })}
                        <p className="muted">Ukupno: {Math.round(day.totals.calories)} kcal</p>
                    </>
                )}
            </section>

            <h2 className="cd__title">Planovi ishrane</h2>
            <section className="card">
                {msg && <div className={`alert alert--${msg.type} cd__gap`}>{msg.text}</div>}
                {assigned.length === 0 ? <p className="empty">Klijentu još nije dodeljen plan.</p> : (
                    <ul className="list">
                        {assigned.map(p => (
                            <li key={p.id} className="cd__plan">
                                <div className="cd__plan-row">
                                    <button type="button" className="link" onClick={() => toggle(p.id)}>
                                        {openId === p.id ? '▾' : '▸'} {p.name}
                                    </button>
                                    <span className="row-actions">
                                        <Link className="btn btn--ghost btn--sm link-btn" to={`/plans/${p.id}/edit`}>Uredi</Link>
                                        <button className="btn btn--outline-danger btn--sm" onClick={() => unassign(p.id)}>Skini</button>
                                    </span>
                                </div>
                                {openId === p.id && (openPlan ? <PlanView plan={openPlan} /> : <p className="empty">Učitavanje...</p>)}
                            </li>
                        ))}
                    </ul>
                )}
                <div className="inline-form cd__gap">
                    <label className="field">
                        <span>Dodeli plan</span>
                        <select value={planId} onChange={e => setPlanId(e.target.value)}>
                            <option value="">Izaberi plan...</option>
                            {free.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                    </label>
                    <button className="btn" disabled={!planId} onClick={assign}>Dodeli</button>
                </div>
                {myPlans.length === 0 && <p className="muted">Prvo napravi plan na stranici <Link to="/plans/new">Planovi</Link>.</p>}
            </section>
        </>
    )
}