import { useEffect, useRef, useState } from 'react'
import Thumb from './Thumb'
import './Media.css'

export default function ImagePicker({ url, file, onChange }) {
  const ref = useRef(null)
  const [preview, setPreview] = useState(url)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!file) { setPreview(url); return }
    const u = URL.createObjectURL(file)
    setPreview(u)
    return () => URL.revokeObjectURL(u)
  }, [file, url])

  function pick(e) {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 2_000_000) {
      return setError('Slika mora biti JPG, PNG ili WEBP i do 2 MB.')
    }
    setError('')
    onChange(f)
  }

  return (
    <div className="imgpick">
      <Thumb src={preview} alt="" size="md" />
      <div className="imgpick__side">
        <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pick} />
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => ref.current.click()}>
          {preview ? 'Promeni sliku' : 'Dodaj sliku'}
        </button>
        {file && <span className="muted">Biće sačuvana uz formu.</span>}
        {error && <span className="imgpick__err">{error}</span>}
      </div>
    </div>
  )
}