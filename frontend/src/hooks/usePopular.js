import { useEffect, useState } from 'react'
import { api } from '../api'
import { subscribeLive } from '../live'

// Rang lista namirnica: pocetno stanje preko REST-a, a azuriranja stizu preko socket-a.
export function usePopular(top = 10) {
  const [items, setItems] = useState([])

  useEffect(() => {
    api.popular(top).then(setItems).catch(() => {})
  }, [top])

  useEffect(() => subscribeLive('popularUpdated', list => setItems(list.slice(0, top))), [top])

  return items
}
