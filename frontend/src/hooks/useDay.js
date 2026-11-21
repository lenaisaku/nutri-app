import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'

const EMPTY = { totals: { calories: 0, protein: 0, carbs: 0, fat: 0 }, count: 0, meals: [] }


export function useDay(date) {
  const [state, setState] = useState({ date: null, day: EMPTY })

  const reload = useCallback(
    () => api.getDay(date)
      .then(day => setState({ date, day }))
      .catch(() => setState({ date, day: EMPTY })),
    [date]
  )

  useEffect(() => { reload() }, [reload])

  const add = async data => {
    await api.addMeal({ ...data, date })
    await reload()
  }
  const remove = async id => {
    await api.deleteMeal(date, id)
    await reload()
  }

  return { day: state.date === date ? state.day : EMPTY, loading: state.date !== date, add, remove }
}
