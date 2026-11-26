import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import FoodPicker from '../components/FoodPicker'
import './Nutri.css'
import './RecipeForm.css'
import ImagePicker from '../components/ImagePicker'
import Thumb from '../components/Thumb'
import AudiencePicker from '../components/AudiencePicker'
import AudienceTags from '../components/AudienceTags'

export default function RecipeForm() {
    const [file, setFile] = useState(null)
    const [imageUrl, setImageUrl] = useState(null)
    const [goals, setGoals] = useState([])
const [safeFor, setSafeFor] = useState([])
    const { id } = useParams()
    const nav = useNavigate()
    const [form, setForm] = useState({ name: '', description: '', instructions: '', servings: 1 })
    const [ingredients, setIngredients] = useState([])   
    const [loading, setLoading] = useState(!!id)
    const [saving, setSaving] = useState(false)
    const [msg, setMsg] = useState(null)

    useEffect(() => {
        if (!id) return
        api.recipe(id).then(r => {
            setForm({ name: r.name, description: r.description ?? '', instructions: r.instructions ?? '', servings: r.servings })
            setGoals(r.goals ?? []); setSafeFor(r.safeFor ?? [])
            setImageUrl(r.imageUrl ?? null)
            setIngredients(r.ingredients.map(i => ({
                foodId: i.foodId, name: i.name, grams: i.grams, kcal100: i.grams ? (i.calories / i.grams) * 100 : 0,
            })))
        }).catch(e => setMsg({ type: 'error', text: e.message })).finally(() => setLoading(false))
    }, [id])

    const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }))

    function addFood(food) {
        setIngredients(list => list.some(i => i.foodId === food.id)
            ? list
            : [...list, { foodId: food.id, name: food.name, kcal100: food.caloriesPer100g, grams: 100 }])
    }
    const setGrams = (foodId, grams) =>
        setIngredients(list => list.map(i => (i.foodId === foodId ? { ...i, grams } : i)))
    const removeFood = foodId => setIngredients(list => list.filter(i => i.foodId !== foodId))

    const total = ingredients.reduce((s, i) => s + (i.kcal100 * Number(i.grams || 0)) / 100, 0)
    const servings = Number(form.servings) || 1

    async function submit(e) {
        e.preventDefault()
        setMsg(null)
        if (ingredients.length === 0) return setMsg({ type: 'error', text: 'Dodaj bar jedan sastojak.' })
        const payload = {
            name: form.name,
            description: form.description || null,
            instructions: form.instructions || null,
            servings,
            goals,
            safeFor,
            ingredients: ingredients.map(i => ({ foodId: i.foodId, grams: Number(i.grams) })),
        }
        setSaving(true)
        try {
            if (id) {
                let rid = id
                if (id) await api.updateRecipe(id, payload)
                else rid = (await api.createRecipe(payload)).id
                if (file) await api.uploadRecipeImage(rid, file)
                nav(`/recipes/${rid}`)
            } else {
                const res = await api.createRecipe(payload)
                nav(`/recipes/${res.id}`)
            }
        } catch (err) {
            setMsg({ type: 'error', text: err.message })
            setSaving(false)
        }
    }

    if (loading) return <p className="loading">Učitavanje...</p>

    return (
        <>
            <Link to={id ? `/recipes/${id}` : '/recipes'} className="back">← Nazad</Link>
            <h1>{id ? 'Izmena recepta' : 'Novi recept'}</h1>
            <p className="page__subtitle">Nutrijenti i alergeni se računaju automatski iz sastojaka.</p>

            <form className="stack" onSubmit={submit}>
                <section className="card">
                    <h3>Osnovno</h3>
                    <div className="grid grid--2">
                        <label className="field">
                            <span>Naziv</span>
                            <input value={form.name} onChange={set('name')} required minLength={2} maxLength={120} />
                        </label>
                        <label className="field">
                            <span>Broj porcija</span>
                            <input type="number" min="1" max="50" value={form.servings} onChange={set('servings')} required />
                        </label>
                        <label className="field rf__wide">
                            <span>Kratak opis</span>
                            <input value={form.description} onChange={set('description')} maxLength={500} />
                        </label>
                        <label className="field rf__wide">
                            <span>Priprema</span>
                            <textarea rows={5} maxLength={4000} value={form.instructions} onChange={set('instructions')} />
                        </label>
                        <ImagePicker url={imageUrl} file={file} onChange={setFile} />
                        <AudiencePicker goals={goals} safeFor={safeFor} onGoals={setGoals} onSafeFor={setSafeFor} />
                    </div>
                </section>

                <section className="card">
                    <h3>Sastojci</h3>
                    <FoodPicker selected={null} onSelect={addFood} />
                    {ingredients.length === 0 ? (
                        <p className="empty rf__empty">Pretraži namirnicu iznad da je dodaš.</p>
                    ) : (
                        <ul className="list rf__list">
                            {ingredients.map(i => (
                                <li key={i.foodId}>
                                    <span>{i.name}</span>
                                    <span className="rf__right">
                                        <input
                                            className="rf__grams" type="number" min="1" max="5000" required
                                            value={i.grams} onChange={e => setGrams(i.foodId, e.target.value)}
                                        />
                                        <span className="muted">g</span>
                                        <span className="muted rf__kcal">{Math.round((i.kcal100 * Number(i.grams || 0)) / 100)} kcal</span>
                                        <button type="button" className="btn btn--outline-danger btn--sm" onClick={() => removeFood(i.foodId)}>×</button>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                    {ingredients.length > 0 && (
                        <p className="muted">
                            Ukupno {Math.round(total)} kcal · {Math.round(total / servings)} kcal po porciji
                        </p>
                    )}
                </section>

                {msg && <div className={`alert alert--${msg.type}`}>{msg.text}</div>}
                <div>
                    <button className="btn" type="submit" disabled={saving}>{saving ? 'Čuvanje...' : 'Sačuvaj recept'}</button>
                </div>
            </form>
        </>
    )
}