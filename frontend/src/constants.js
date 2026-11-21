export const ROLE_LABELS = {
  User: 'Korisnik',
  Nutritionist: 'Nutricionista',
  PendingNutritionist: 'Nutricionista (čeka odobrenje)',
  Admin: 'Administrator',
}
export const ROLES = ['User', 'Nutritionist', 'Admin']   
export const STAFF_ROLES = ['Admin', 'Nutritionist']
export const TRACKING_ROLES = ['User', 'Nutritionist', 'Admin']   // svi osim PendingNutritionist
export const MEAL_TYPES = [
  { value: 'breakfast', label: 'Doručak' },
  { value: 'lunch', label: 'Ručak' },
  { value: 'dinner', label: 'Večera' },
  { value: 'snack', label: 'Užina' },
]
