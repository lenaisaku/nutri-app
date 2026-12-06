export function calcBmi(heightCm, weightKg) {
  if (!heightCm || !weightKg) return null
  const m = heightCm / 100
  return weightKg / (m * m)
}

export function bmiCategory(bmi) {
  if (bmi < 18.5) return { label: 'Neuhranjenost', tone: 'warn' }
  if (bmi < 25) return { label: 'Normalna težina', tone: 'ok' }
  if (bmi < 30) return { label: 'Povećana težina', tone: 'warn' }
  return { label: 'Gojaznost', tone: 'high' }
}


export function suggestCalories({ heightCm, weightKg, birthYear, gender, activityLevel, goals = [], goalAdjust = {} }) {
  if (!heightCm || !weightKg || !birthYear || !activityLevel) return null
  const age = new Date().getFullYear() - birthYear
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  const bmr = gender === 'M' ? base + 5 : gender === 'F' ? base - 161 : base - 78
  const factor = { low: 1.2, medium: 1.55, high: 1.725 }[activityLevel]
  const maintenance = bmr * factor

  const pcts = goals.map(g => goalAdjust[g] ?? 0).filter(p => p !== 0)
  const wantsLoss = pcts.some(p => p < 0)
  const wantsGain = pcts.some(p => p > 0)
  const strongest = pcts.reduce((m, p) => (Math.abs(p) > Math.abs(m) ? p : m), 0)
  const adjust = (wantsLoss && wantsGain ? 0 : strongest) / 100

  const floor = gender === 'M' ? 1500 : 1200
  const raw = maintenance * (1 + adjust)
  const round10 = v => Math.round(v / 10) * 10

  return {
    kcal: round10(Math.max(raw, floor)),
    maintenance: round10(maintenance),
    adjust,                
    limited: raw < floor,
  }
}