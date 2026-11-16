import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api'
import { calcBmi, bmiCategory } from '../../utils/health'

const stats = [
    { label: 'Kalorije', value: 0, unit: 'kcal' },
    { label: 'Proteini', value: 0, unit: 'g' },
    { label: 'Ugljeni hidrati', value: 0, unit: 'g' },
    { label: 'Masti', value: 0, unit: 'g' },
]

export default function UserDashboard({ user }) {
    const [recs, setRecs] = useState([])
    const [profile, setProfile] = useState(null)
    useEffect(() => { api.getProfile().then(setProfile).catch(() => { }) }, [])
    const bmi = profile ? calcBmi(profile.heightCm, profile.weightKg) : null
    useEffect(() => {
        api.recommendations().then(setRecs).catch(() => setRecs([]))
    }, [])

    return (
        <>
            <h1>Zdravo, {user.name}</h1>
            <p className="page__subtitle">Evo pregleda tvog današnjeg dana.</p>

            <section className="grid grid--stats dash__section">
                {stats.map(s => (
                    <div className="card stat" key={s.label}>
                        <span className="stat__label">{s.label}</span>
                        <span className="stat__value">{s.value} <small>{s.unit}</small></span>
                    </div>
                ))}

                <div className="card stat">
                    <span className="stat__label">BMI</span>
                    <span className="stat__value">{bmi ? bmi.toFixed(1) : '-'}</span>
                    {bmi
                        ? <small className="stat__label">{bmiCategory(bmi).label}</small>
                        : <Link to="/profile" className="stat__label">Unesi visinu i težinu</Link>}
                </div>
            </section>

            <div className="grid grid--2">
                <section className="card">
                    <h3>Današnji obroci</h3>
                    <p className="empty">Još nema unosa.</p>
                </section>

                <section className="card">
                    <h3>Preporuke za tebe</h3>
                    {recs.length === 0 ? (
                        <p className="empty">
                            Nema preporuka. <Link to="/profile">Izaberi cilj u profilu</Link>.
                        </p>
                    ) : (
                        <ul className="list">
                            {recs.map(r => (
                                <li key={r.name}>
                                    <span>{r.name}</span>
                                    <span className="badge">{r.score.toFixed(1)}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </>
    )
}