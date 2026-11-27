import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { DAY_NAMES, MEAL_TYPES } from '../constants'
import FoodPicker from '../components/FoodPicker'
import PlanView from '../components/PlanView'
import AudiencePicker from '../components/AudiencePicker'

import './Nutri.css'

export default function PlanEditor() {
    const { id } = useParams()
    const nav = useNavigate()
    const [name, setName] = useState('')
    const [notes, setNotes] = useState('')
    const [items, setItems] = useState([])   
    const [recipes, setRecipes] = useState([])
    const [loading, setLoading] = useState(!!id)
    const [saving, setSaving] = useState(false)
    const [msg, setMsg] = useState(null)
    const [goals, setGoals] = useState([])
const [safeFor, setSafeFor] = useState([])
    const [day, setDay] = useState(1)
    const [mealType, setMealType] = useState('breakfast')
    const [kind, setKind] = useState('food')   
    const [amount, setAmount] = useState('100')
    const [recipeId, setRecipeId] = useState('')

    useEffect(() => {
        api.recipes('', false, false, 1, 50).then(r => setRecipes(r.items)).catch(() => { })
    }, [])

    useEffect(() => {
        if (!id) return
        api.plan(id).then(p => {
            setName(p.name)
            setNotes(p.notes ?? '')
            setItems(p.items)
            setGoals(p.goals ?? [])
            setSafeFor(p.safeFor ?? [])
        }).catch(e => setMsg({ type: 'error', text: e.message })).finally(() => setLoading(false))
    }, [id])

    function addItem(entry) {
        setItems(list => [...list, { day, mealType, calories: 0, ...entry }])
    }

    async function addFood(food) {
        const detail = await api.getFood(food.id)
        const grams = Number(amount) || 100
        addItem({
            foodId: food.id, name: food.name, amount: grams, unit: 'g',
            calories: Math.round((food.caloriesPer100g * grams) / 100),
            protein: Math.round(((detail.protein || 0) * grams / 100) * 10) / 10,
            carbs: Math.round(((detail.carbs || 0) * grams / 100) * 10) / 10,
            fat: Math.round(((detail.fat || 0) * grams / 100) * 10) / 10,
        })
    }

    function addRecipe() {
        const r = recipes.find(x => x.id === recipeId)
        if (!r) return
        const portions = Number(amount) || 1
        addItem({
            recipeId: r.id, name: r.name, amount: portions, unit: 'porcija',
            calories: Math.round(r.perServing.calories * portions),
            protein: Math.round(r.perServing.protein * portions * 10) / 10,
            carbs: Math.round(r.perServing.carbs * portions * 10) / 10,
            fat: Math.round(r.perServing.fat * portions * 10) / 10,
        })
        setRecipeId('')
    }

    const removeItem = idx => setItems(list => list.filter((_, i) => i !== idx))

    function switchKind(k) {
        setKind(k)
        setAmount(k === 'food' ? '100' : '1')
    }

    async function submit(e) {
        e.preventDefault()
        setMsg(null)
        if (items.length === 0) return setMsg({ type: 'error', text: 'Dodaj bar jednu stavku u plan.' })
        const payload = {
            name,
            goals,
            safeFor,
            notes: notes || null,
            items: items.map(i => ({
                day: i.day, mealType: i.mealType, foodId: i.foodId ?? null, recipeId: i.recipeId ?? null, amount: Number(i.amount),
            })),
        }
        setSaving(true)
        try {
            if (id) {
                await api.updatePlan(id, payload)
                setMsg({ type: 'ok', text: 'Plan je sačuvan.' })
            } else {
                const res = await api.createPlan(payload)
                setMsg({ type: 'ok', text: 'Plan je sačuvan.' })
                nav(`/plans/${res.id}/edit`, { replace: true })
            }
        } catch (err) {
            setMsg({ type: 'error', text: err.message })
        } finally {
            setSaving(false)
        }
    }

    if (loading) return <p className="loading">Učitavanje...</p>

    return (
        <>
            <Link to="/plans" className="back">← Planovi</Link>
            <h1>{id ? 'Izmena plana' : 'Novi plan ishrane'}</h1>
            <p className="page__subtitle">Izmene plana odmah važe i za klijente kojima je dodeljen.</p>

            <form className="stack" onSubmit={submit}>
                <section className="card">
                    <h3>Osnovno</h3>
                    <div className="grid grid--2">
                        <label className="field">
                            <span>Naziv plana</span>
                            <input value={name} onChange={e => setName(e.target.value)} required minLength={2} maxLength={120} />
                        </label>
                        <label className="field">
                            <span>Napomena</span>
                            <input value={notes} onChange={e => setNotes(e.target.value)} maxLength={1000} />
                        </label>
                        <AudiencePicker goals={goals} safeFor={safeFor} onGoals={setGoals} onSafeFor={setSafeFor} />
                    </div>
                </section>

                <section className="card">
                    <h3>Dodaj stavku</h3>
                    <div className="inline-form">
                        <label className="field">
                            <span>Dan</span>
                            <select value={day} onChange={e => setDay(Number(e.target.value))}>
                                {DAY_NAMES.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
                            </select>
                        </label>
                        <label className="field">
                            <span>Obrok</span>
                            <select value={mealType} onChange={e => setMealType(e.target.value)}>
                                {MEAL_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                            </select>
                        </label>
                        <label className="field">
                            <span>Vrsta</span>
                            <select value={kind} onChange={e => switchKind(e.target.value)}>
                                <option value="food">Namirnica</option>
                                <option value="recipe">Recept</option>
                            </select>
                        </label>
                        <label className="field">
                            <span>{kind === 'food' ? 'Količina (g)' : 'Porcije'}</span>
                            <input type="number" min="0.1" step="any" value={amount} onChange={e => setAmount(e.target.value)} />
                        </label>
                    </div>

                    <div className="pe__pick">
                        {kind === 'food' ? (
                            <FoodPicker selected={null} onSelect={addFood} />
                        ) : (
                            <div className="inline-form">
                                <label className="field">
                                    <span>Recept</span>
                                    <select value={recipeId} onChange={e => setRecipeId(e.target.value)}>
                                        <option value="">Izaberi recept...</option>
                                        {recipes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                                    </select>
                                </label>
                                <button type="button" className="btn" disabled={!recipeId} onClick={addRecipe}>Dodaj</button>
                            </div>
                        )}
                    </div>
                </section>

                <section className="card">
                    <h3>Stavke plana ({items.length})</h3>
                    <p className="muted">Ukupno: {Math.round(items.reduce((s, i) => s + (i.calories || 0), 0))} kcal · Proteini: {items.reduce((s, i) => s + (i.protein || 0), 0).toFixed(1)} g · UH: {items.reduce((s, i) => s + (i.carbs || 0), 0).toFixed(1)} g · Masti: {items.reduce((s, i) => s + (i.fat || 0), 0).toFixed(1)} g</p>
                    {items.length === 0 ? <p className="empty">Plan je prazan.</p> : (
                        <div className="table-wrap">
                            <table className="table">
                                <thead><tr><th>Dan</th><th>Obrok</th><th>Stavka</th><th>Količina</th><th>kcal</th><th>Proteini</th><th>UH</th><th>Masti</th><th></th></tr></thead>
                                <tbody>
                                    {items.map((i, idx) => (
                                        <tr key={idx}>
                                            <td>{DAY_NAMES[i.day - 1]}</td>
                                            <td>{MEAL_TYPES.find(t => t.value === i.mealType)?.label}</td>
                                            <td>{i.name} {i.recipeId && <span className="badge">recept</span>}</td>
                                            <td>{i.amount} {i.unit}</td>
                                            <td>{Math.round(i.calories || 0)}</td>
                                            <td>{(i.protein || 0).toFixed(1)} g</td>
                                            <td>{(i.carbs || 0).toFixed(1)} g</td>
                                            <td>{(i.fat || 0).toFixed(1)} g</td>
                                            <td><button type="button" className="btn btn--outline-danger btn--sm" onClick={() => removeItem(idx)}>×</button></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {msg && <div className={`alert alert--${msg.type}`}>{msg.text}</div>}
                <div><button className="btn" type="submit" disabled={saving}>{saving ? 'Čuvanje...' : 'Sačuvaj plan'}</button></div>
            </form>

            {id && items.length > 0 && (
                <section className="card pe__preview">
                    <h3>Pregled (kako ga vidi klijent)</h3>
                    <PlanView plan={{ items }} />
                </section>
            )}
        </>
    )
}