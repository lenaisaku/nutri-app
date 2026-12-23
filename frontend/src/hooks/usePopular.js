import { useEffect, useState } from 'react'
import { api } from '../api'
import { subscribeLive } from '../live'

export function usePopular(top = 10) {
  const [items, setItems] = useState([])

  useEffect(() => {
    api.popular(top).then(setItems).catch(() => {})
  }, [top])

  useEffect(() => subscribeLive('popularUpdated', list => setItems(list.slice(0, top))), [top])

  return items
}
