import { notFound } from 'next/navigation'

/** Página oculta temporalmente (404). Ver src/lib/hidden-pages.ts. Borrar este archivo para volver a mostrarla. */
export default function HiddenLayout(): never {
  notFound()
}
