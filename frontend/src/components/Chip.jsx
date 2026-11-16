export default function Chip({ label, checked, onChange }) {
  return (
    <label className={`chip ${checked ? 'chip--on' : ''}`}>
      <input type="checkbox" checked={checked} onChange={onChange} />
      {label}
    </label>
  )
}