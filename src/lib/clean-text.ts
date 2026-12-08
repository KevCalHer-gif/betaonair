/**
 * Devuelve el texto sin espacios sobrantes, o null si es demasiado corto para ser real
 * (por ejemplo " ." o "a"). Evita que un valor basura del CMS reemplace al texto por defecto.
 */
export function cleanText(value: string | null | undefined, minLength = 5): string | null {
  const text = (value ?? '').trim()
  return text.length >= minLength ? text : null
}
