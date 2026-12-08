/** "Hoy", "Hace 3 días", "Hace 1 semana"… a partir de una fecha ISO. */
export function timeAgo(iso: string): string {
  if (!iso) return ''
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  if (days <= 0) return 'Hoy'
  if (days === 1) return 'Hace 1 día'
  if (days < 7) return `Hace ${days} días`
  const weeks = Math.floor(days / 7)
  if (weeks < 5) return weeks === 1 ? 'Hace 1 semana' : `Hace ${weeks} semanas`
  const months = Math.max(1, Math.floor(days / 30))
  return months === 1 ? 'Hace 1 mes' : `Hace ${months} meses`
}
