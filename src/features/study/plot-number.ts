// Preview only. The server remains authoritative for units, tolerance and grading.
export function plotNumber(input: string | undefined, unit: string): number | null {
  if (!input?.trim()) return null
  const match = input
    .trim()
    .match(/^([+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?)\s*([a-zA-ZΩµμ0-9/^*%²³.-]*)$/)
  if (!match) return null
  const normalize = (s: string) => {
    const unit = s
      .replace(/Ω/g, 'ohm')
      .replace(/[μµ]/g, 'u')
      .replace(/²/g, '2')
      .replace(/³/g, '3')
      .replace(/\^2/g, '2')
      .replace(/\^3/g, '3')
    const products: Record<string, string> = { 'N*m': 'Nm', 'N*mm': 'Nmm', 'kg*m2': 'kgm2' }
    return products[unit] ?? unit
  }
  const suffix = normalize(match[2])
  unit = normalize(unit)
  let scale = 1
  if (suffix && suffix !== unit) {
    if (suffix === 'km/h' && unit === 'm/s') scale = 1 / 3.6
    else {
      const prefixes: Record<string, number> = {
        p: 1e-12,
        n: 1e-9,
        u: 1e-6,
        m: 1e-3,
        k: 1e3,
        M: 1e6,
      }
      if (!/^[a-zA-Z]+$/.test(unit) || suffix.slice(1) !== unit || !(suffix[0] in prefixes))
        return null
      scale = prefixes[suffix[0]]
    }
  }
  const result = Number(match[1].replace(',', '.')) * scale
  return Number.isFinite(result) && Math.abs(result) <= 1e100 ? result : null
}
