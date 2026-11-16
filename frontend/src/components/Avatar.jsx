import './Avatar.css'

export default function Avatar({ user, size = 'md' }) {
  const initials = (user?.name || '?')
    .split(' ')
    .map(p => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  if (user?.avatarUrl) {
    return <img className={`avatar avatar--${size}`} src={user.avatarUrl} alt={user.name} />
  }
  return <div className={`avatar avatar--${size} avatar--initials`}>{initials}</div>
}