import { usePopular } from '../hooks/usePopular'
import './PopularFoods.css'

export default function PopularFoods({ top = 5 }) {
  const items = usePopular(top)
  const max = items[0]?.count || 1

  return (
    <section className="card dash__section popular">
      <div className="popular__head">
        <h3>Najpopularnije namirnice</h3>
        <span className="badge popular__live">uživo</span>
      </div>

      {items.length === 0 ? (
        <p className="empty">Još nema unosa.</p>
      ) : (
        <ol className="popular__list">
          {items.map((f, i) => (
            <li key={f.foodId}>
              <span className="popular__rank">{i + 1}</span>
              <div className="popular__body">
                <div className="popular__row">
                  <span>{f.name}</span>
                  <span className="popular__count">{f.count}×</span>
                </div>
                <div className="popular__bar">
                  <div className="popular__fill" style={{ width: `${(f.count / max) * 100}%` }} />
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
