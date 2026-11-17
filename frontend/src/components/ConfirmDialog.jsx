import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import './ConfirmDialog.css'

const ConfirmContext = createContext(null)

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null)
  const resolver = useRef(null)

  const confirm = useCallback(
    opts =>
      new Promise(resolve => {
        resolver.current = resolve
        setState({
          title: 'Da li ste sigurni?',
          message: '',
          confirmText: 'Potvrdi',
          cancelText: 'Otkaži',
          danger: false,
          ...opts,
        })
      }),
    []
  )

  function close(result) {
    resolver.current?.(result)
    resolver.current = null
    setState(null)
  }

  useEffect(() => {
    if (!state) return
    const onKey = e => { if (e.key === 'Escape') close(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [state])

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state && (
        <div className="modal" onMouseDown={() => close(false)}>
          <div className="modal__box" role="dialog" aria-modal="true" onMouseDown={e => e.stopPropagation()}>
            <h3>{state.title}</h3>
            {state.message && <p>{state.message}</p>}
            <div className="modal__actions">
              <button className="btn btn--ghost" autoFocus onClick={() => close(false)}>{state.cancelText}</button>
              <button className={`btn ${state.danger ? 'btn--danger' : ''}`} onClick={() => close(true)}>
                {state.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  )
}

export const useConfirm = () => useContext(ConfirmContext)