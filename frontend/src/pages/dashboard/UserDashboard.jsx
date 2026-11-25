import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api'
import { calcBmi, bmiCategory } from '../../utils/health'
import { todayISO } from '../../utils/date'
import { useDay } from '../../hooks/useDay'
import StatsGrid from '../../components/StatsGrid'
import CalorieProgress from '../../components/CalorieProgress'
import PopularFoods from '../../components/PopularFoods'
import PlanSuggestions from '../../components/PlanSuggestions'
import RecipesForYou from '../../components/RecipesForYou'

export default function UserDashboard({ user }) {
    const [recs, setRecs] = useState([])
    const [profile, setProfile] = useState(null)
    const { day } = useDay(todayISO())

    useEffect(() => { api.getProfile().then(setProfile).catch(() => { }) }, [])
    useEffect(() => { api.recommendations().then(setRecs).catch(() => setRecs([])) }, [])

    const bmi = profile ? calcBmi(profile.heightCm, profile.weightKg) : null

    return (
        <>
            <h1>Zdravo, {user.name}</h1>
            <p className="page__subtitle">Evo pregleda tvog današnjeg dana.</p>

            <StatsGrid totals={day.totals}>
                <div className="card stat">
                    <span className="stat__label">BMI</span>
                    <span className="stat__value">{bmi ? bmi.toFixed(1) : '-'}</span>
                    {bmi
                        ? <small className="stat__label">{bmiCategory(bmi).label}</small>
                        : <Link to="/profile" className="stat__label">Unesi visinu i težinu</Link>}
                </div>
            </StatsGrid>

            <CalorieProgress eaten={day.totals.calories} goal={profile?.dailyCalorieGoal} />
<PlanSuggestions date={todayISO()} />
<RecipesForYou />
            <div className="grid grid--2">
                <section className="card">
                    <h3>Današnji obroci</h3>
                    {day.meals.length === 0 ? (
                        <p className="empty">Još nema unosa. <Link to="/meals">Dodaj obrok</Link>.</p>
                    ) : (
                        <ul className="list">
                            {day.meals.map(m => (
                                <li key={m.id}>
                                    <span>{m.name} <small className="stat__label">{m.grams} g</small></span>
                                    <span className="badge">{Math.round(m.calories)} kcal</span>
                                </li>
                            ))}
                        </ul>
                    )}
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

            <PopularFoods />
        </>
    )
}
