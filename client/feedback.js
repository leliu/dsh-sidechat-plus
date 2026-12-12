import { useState } from 'react'

// Render the current language without replaying a failed action. Only LocalError
// carries a translator. Messages from other plugins and the user's text are opaque.
export class LocalError extends Error {
  constructor(read) {
    super(read())
    this.read = read
  }
}

export const problem = (t, key) => new LocalError(() => t(key))
export const explain = error =>
  error instanceof LocalError ? error.read() : (error?.message ?? String(error ?? ''))

export function useFeedback() {
  const [error, setError] = useState(null)
  return [explain(error), setError]
}
