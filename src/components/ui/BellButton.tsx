'use client'

import { useState } from 'react'

export default function BellButton() {
  const [on, setOn] = useState(false)

  return (
    <button
      type="button"
      className={`bell${on ? ' on' : ''}`}
      aria-label="Avisarme cuando empiece"
      aria-pressed={on}
      onClick={() => setOn((prev) => !prev)}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
      </svg>
    </button>
  )
}
