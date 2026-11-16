import { calcBmi, bmiCategory } from '../utils/health'
import './BmiCard.css'

export default function BmiCard({ heightCm, weightKg }) {
  const bmi = calcBmi(Number(heightCm), Number(weightKg))

  return (
    <section className="card bmi">
      <h3>BMI (indeks telesne mase)</h3>
      {bmi === null ? (
        <p className="empty">Unesi visinu i težinu da vidiš BMI.</p>
      ) : (
        <>
          <div className="bmi__row">
            <span className="bmi__value">{bmi.toFixed(1)}</span>
            <span className={`badge bmi__tag bmi__tag--${bmiCategory(bmi).tone}`}>
              {bmiCategory(bmi).label}
            </span>
          </div>
          <div className="bmi__bar">
            <div className="bmi__marker" style={{ left: `${Math.min(Math.max((bmi - 15) / 25, 0), 1) * 100}%` }} />
          </div>
          <div className="bmi__scale"><span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span></div>
          <p className="bmi__note">Orijentaciona vrednost, ne zamenjuje savet lekara ili nutricioniste.</p>
        </>
      )}
    </section>
  )
}