'use client'

import { useState, FormEvent } from 'react'

export default function ContactoPage() {
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [telefono, setTelefono] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [exito, setExito] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setEnviando(true)
    setError('')
    setExito(false)
    try {
      // Campos alineados con la colección Contacts: nombre, email, telefono, mensaje
      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, email, telefono, mensaje, fechaRecibido: new Date().toISOString() }),
      })
      if (!res.ok) {
        const errorData = await res.json().catch(() => null)
        throw new Error(errorData?.errors?.[0]?.message || `Error ${res.status}: No se pudo enviar el mensaje`)
      }
      setExito(true)
      setNombre('')
      setEmail('')
      setTelefono('')
      setMensaje('')
    } catch (err: any) {
      setError(err.message || 'Error inesperado')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="page" style={{ maxWidth: 600, margin: '0 auto' }}>
      <h1>Contacto</h1>
      {exito && <p style={{ color: '#4caf50' }}>Mensaje enviado correctamente. ✅</p>}
      {error && <p style={{ color: '#f44336' }}>{error}</p>}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <input
          type="text"
          placeholder="Nombre"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          required
          style={{ padding: '0.5rem', background: 'var(--bg2)', color: 'var(--text)', border: '1px solid var(--line)' }}
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={{ padding: '0.5rem', background: 'var(--bg2)', color: 'var(--text)', border: '1px solid var(--line)' }}
        />
        <input
          type="tel"
          placeholder="Teléfono (opcional)"
          value={telefono}
          onChange={(e) => setTelefono(e.target.value)}
          style={{ padding: '0.5rem', background: 'var(--bg2)', color: 'var(--text)', border: '1px solid var(--line)' }}
        />
        <textarea
          placeholder="Mensaje"
          value={mensaje}
          onChange={(e) => setMensaje(e.target.value)}
          required
          rows={5}
          style={{ padding: '0.5rem', background: 'var(--bg2)', color: 'var(--text)', border: '1px solid var(--line)', resize: 'vertical' }}
        />
        <button
          type="submit"
          disabled={enviando}
          style={{
            background: 'var(--red2)',
            color: '#fff',
            padding: '0.75rem',
            border: 'none',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {enviando ? 'Enviando...' : 'Enviar'}
        </button>
      </form>
    </div>
  )
}
