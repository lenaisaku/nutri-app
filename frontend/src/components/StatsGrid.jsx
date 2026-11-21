const items = [
    { key: 'calories', label: 'Kalorije', unit: 'kcal' },
    { key: 'protein', label: 'Proteini', unit: 'g' },
    { key: 'carbs', label: 'Ugljeni hidrati', unit: 'g' },
    { key: 'fat', label: 'Masti', unit: 'g' },
]

export default function StatsGrid({ totals, children }) {
    return (
        <section className="grid grid--stats dash__section">
            {items.map(s => (
                <div className="card stat" key={s.key}>
                    <span className="stat__label">{s.label}</span>
                    <span className="stat__value">
                        {Math.round(totals?.[s.key] ?? 0)} <small>{s.unit}</small>
                    </span>
                </div>
            ))}
            {children}
        </section>
    )
}