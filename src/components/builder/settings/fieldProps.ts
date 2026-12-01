export const field = { variant: 'solo', flat: true, density: 'compact', hideDetails: true } as const

export function toNumber(v: unknown): number | null {
  if (v === '' || v === null || v === undefined) return null
  const n = Number(v)
  return Number.isNaN(n) ? null : n
}
