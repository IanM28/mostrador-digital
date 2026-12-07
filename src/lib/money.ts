const PESOS_PATTERN = /^\d{1,9}(?:,\d{1,2})?$/

export function parsePesosToCents(input: string): number | null {
  if (!PESOS_PATTERN.test(input)) return null

  const [pesos, centavos = ''] = input.split(',')
  const normalizedCents = centavos.padEnd(2, '0')

  return Number(pesos) * 100 + Number(normalizedCents)
}

export function formatCents(cents: number): string {
  if (!Number.isSafeInteger(cents))
    throw new TypeError('El monto en centavos debe ser un entero seguro.')

  const sign = cents < 0 ? '−' : ''
  const absoluteCents = Math.abs(cents)
  const pesos = Math.floor(absoluteCents / 100)
  const centavos = absoluteCents % 100
  const formattedPesos = pesos.toLocaleString('es-AR')
  const formattedCents = centavos === 0 ? '' : `,${centavos.toString().padStart(2, '0')}`

  return `${sign}$${formattedPesos}${formattedCents}`
}
