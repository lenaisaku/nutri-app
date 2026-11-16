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

export function suggestCalories({ heightCm, weightKg, birthYear, gender, activityLevel }) {
  if (!heightCm || !weightKg || !birthYear || !activityLevel) return null
  const age = new Date().getFullYear() - birthYear
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  const bmr = gender === 'M' ? base + 5 : gender === 'F' ? base - 161 : base - 78
  const factor = { low: 1.2, medium: 1.55, high: 1.725 }[activityLevel]
  return Math.round((bmr * factor) / 10) * 10
}