import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth/AuthContext'
import { ROLE_LABELS } from '../constants'
import Avatar from '../components/Avatar'
import Chip from '../components/Chip'
import BmiCard from '../components/BmiCard'
import ChangePasswordForm from '../components/ChangePasswordForm'
import ChangeEmailForm from '../components/ChangeEmailForm'
import { suggestCalories } from '../utils/health'
import '../components/SecurityForms.css'
import './Profile.css'

const GENDERS = [{ v: 'F', l: 'Žensko' }, { v: 'M', l: 'Muško' }, { v: 'O', l: 'Drugo' }]
const ACTIVITY = [
    { v: 'low', l: 'Mala (sedentarno)' },
    { v: 'medium', l: 'Umerena' },
    { v: 'high', l: 'Visoka' },
]

const toNum = v => (v === '' || v == null ? null : Number(v))
const toggle = (list, name) => (list.includes(name) ? list.filter(x => x !== name) : [...list, name])

export default function Profile() {
    const { user, setUser } = useAuth()
    const fileRef = useRef(null)

    const [form, setForm] = useState(null)
    const [goals, setGoals] = useState([])
    const [allergens, setAllergens] = useState([])
    const [lookups, setLookups] = useState({ goals: [], allergens: [] })
    const [msg, setMsg] = useState(null)
    const [saving, setSaving] = useState(false)

    const [initial, setInitial] = useState(null)

    useEffect(() => {
        Promise.all([api.getProfile(), api.lookups()]).then(([p, l]) => {
            const f = {
                name: p.name,
                heightCm: p.heightCm ?? '',
                weightKg: p.weightKg ?? '',
                birthYear: p.birthYear ?? '',
                gender: p.gender ?? '',
                activityLevel: p.activityLevel ?? '',
                dailyCalorieGoal: p.dailyCalorieGoal ?? '',
            }
            setForm(f)
            setGoals(p.goals)
            setAllergens(p.allergens)
            setInitial({ form: f, goals: p.goals, allergens: p.allergens })
            setLookups(l)
        })
    }, [])

    if (!form) return <p className="loading">Učitavanje...</p>

    const set = key => e => {
        setMsg(null)
        setForm(f => ({ ...f, [key]: e.target.value }))
    }
    const sameList = (a, b) => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|')

    const dirty =
        JSON.stringify(form) !== JSON.stringify(initial.form) ||
        !sameList(goals, initial.goals) ||
        !sameList(allergens, initial.allergens)

    function suggest() {
        const r = suggestCalories({
            heightCm: toNum(form.heightCm),
            weightKg: toNum(form.weightKg),
            birthYear: toNum(form.birthYear),
            gender: form.gender,
            activityLevel: form.activityLevel,
            goals,
            goalAdjust: lookups.goalAdjust ?? {},
        })
        if (!r) {
            return setMsg({ type: 'error', text: 'Za predlog unesi visinu, težinu, godinu rođenja i fizičku aktivnost.' })
        }
        setForm(f => ({ ...f, dailyCalorieGoal: r.kcal }))

        const pct = Math.round(Math.abs(r.adjust) * 100)
        let text = r.adjust < 0
            ? `Održavanje težine je oko ${r.maintenance} kcal, predlog je ${pct}% manje (deficit).`
            : r.adjust > 0
                ? `Održavanje težine je oko ${r.maintenance} kcal, predlog je ${pct}% više (suficit).`
                : `Predlog je održavanje težine (${r.maintenance} kcal). Izaberi cilj da bi se uračunao deficit ili suficit.`
        if (r.limited) text += ' Predlog je podignut na bezbedan minimum.'
        setMsg({ type: 'ok', text })
    }

    async function submit(e) {
        e.preventDefault()
        setMsg(null)
        setSaving(true)
        try {
            const saved = await api.updateProfile({
                name: form.name,
                heightCm: toNum(form.heightCm),
                weightKg: toNum(form.weightKg),
                birthYear: toNum(form.birthYear),
                gender: form.gender || null,
                activityLevel: form.activityLevel || null,
                dailyCalorieGoal: toNum(form.dailyCalorieGoal),
            })
            await api.savePreferences({ goals, allergens })
            setInitial({ form, goals, allergens })
            setUser(u => ({ ...u, name: saved.name }))
            setMsg({ type: 'ok', text: 'Izmene su sačuvane.' })
        } catch (err) {
            setMsg({ type: 'error', text: err.message })
        } finally {
            setSaving(false)
        }
    }

    async function onFile(e) {
        const file = e.target.files[0]
        e.target.value = ''
        if (!file) return
        try {
            const res = await api.uploadAvatar(file)
            setUser(u => ({ ...u, avatarUrl: res.avatarUrl }))
            setMsg({ type: 'ok', text: 'Slika je promenjena.' })
        } catch (err) {
            setMsg({ type: 'error', text: err.message })
        }
    }

    return (
        <>
            <h1>Podešavanje profila</h1>
            <p className="page__subtitle">Ovi podaci se koriste za personalizovane preporuke.</p>

            <form onSubmit={submit}>
                <div className="profile">
                    <div className="profile__col">
                        <section className="card profile__head">
                            <Avatar user={user} size="xl" />
                            <div className="profile__info">
                                <h3>{user.name}</h3>
                                <span className="profile__email">{user.email}</span>
                                <span className="badge">{ROLE_LABELS[user.role]}</span>
                            </div>
                            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={onFile} />
                            <button type="button" className="btn btn--ghost" onClick={() => fileRef.current.click()}>
                                Promeni sliku
                            </button>
                        </section>

                        <section className="card">
                            <h3>Osnovni podaci</h3>
                            <div className="grid grid--2">
                                <label className="field">
                                    <span>Ime</span>
                                    <input value={form.name} onChange={set('name')} required minLength={2} />
                                </label>
                                <label className="field">
                                    <span>Godina rođenja</span>
                                    <input type="number" min="1900" max="2015" value={form.birthYear} onChange={set('birthYear')} />
                                </label>
                                <label className="field">
                                    <span>Visina (cm)</span>
                                    <input type="number" min="50" max="260" value={form.heightCm} onChange={set('heightCm')} />
                                </label>
                                <label className="field">
                                    <span>Težina (kg)</span>
                                    <input type="number" min="20" max="400" step="0.1" value={form.weightKg} onChange={set('weightKg')} />
                                </label>
                                <label className="field">
                                    <span>Pol</span>
                                    <select value={form.gender} onChange={set('gender')}>
                                        <option value="">Nije navedeno</option>
                                        {GENDERS.map(g => <option key={g.v} value={g.v}>{g.l}</option>)}
                                    </select>
                                </label>
                                <label className="field">
                                    <span>Fizička aktivnost</span>
                                    <select value={form.activityLevel} onChange={set('activityLevel')}>
                                        <option value="">Nije navedeno</option>
                                        {ACTIVITY.map(a => <option key={a.v} value={a.v}>{a.l}</option>)}
                                    </select>
                                </label>
                                <label className="field profile__wide">
                                    <span>Dnevni cilj (kcal)</span>
                                    <input type="number" min="500" max="10000" value={form.dailyCalorieGoal} onChange={set('dailyCalorieGoal')} />
                                </label>
                            </div>
                            <button type="button" className="link profile__suggest" onClick={suggest}>
                                Predloži dnevni cilj na osnovu mojih podataka
                            </button>
                        </section>
                    </div>

                    <div className="profile__col">
                        <BmiCard heightCm={form.heightCm} weightKg={form.weightKg} />

                        <section className="card">
                            <h3>Moji ciljevi</h3>
                            <div className="chips">
                                {lookups.goals.map(g => (
                                    <Chip key={g} label={g} checked={goals.includes(g)} onChange={() => setGoals(toggle(goals, g))} />
                                ))}
                            </div>
                        </section>

                        <section className="card">
                            <h3>Alergije i intolerancije</h3>
                            <div className="chips">
                                {lookups.allergens.map(a => (
                                    <Chip key={a} label={a} checked={allergens.includes(a)} onChange={() => setAllergens(toggle(allergens, a))} />
                                ))}
                            </div>
                        </section>

                        {msg && <div className={`alert alert--${msg.type}`}>{msg.text}</div>}
                        <div>
                            <button className="btn" type="submit" disabled={saving || !dirty}>
                                {saving ? 'Čuvanje...' : 'Sačuvaj izmene'}
                            </button>
                        </div>
                    </div>
                </div>
            </form>

            <section className="card profile__security">
                <h3>Bezbednost naloga</h3>
                <div className="grid grid--2 profile__security-grid">
                    <ChangeEmailForm currentEmail={user.email} />
                    <ChangePasswordForm />
                </div>
            </section>
        </>
    )
}