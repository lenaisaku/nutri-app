import './Media.css'

export default function Thumb({ src, alt, size = 'sm' }) {
  return src
    ? <img className={`thumb thumb--${size}`} src={src} alt={alt} />
    : <div className={`thumb thumb--${size} thumb--empty`} aria-hidden="true">🍽</div>
}