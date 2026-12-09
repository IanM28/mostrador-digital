import type { CashSummary } from './cash-day-summary'

export type DailyCloseStatus = 'open' | 'closed'

interface CalculateDailyCloseInput {
  openingCashCents: number
  countedCashCents: number
  summary: CashSummary
}

export interface DailyCloseCalculation {
  expectedCashCents: number
  differenceCents: number
}

export function calculateDailyClose({
  openingCashCents,
  countedCashCents,
  summary,
}: CalculateDailyCloseInput): DailyCloseCalculation {
  assertNonNegativeCents(openingCashCents, 'El fondo inicial')
  assertNonNegativeCents(countedCashCents, 'El efectivo contado')

  const cashAmounts = summary.byPaymentMethod.efectivo
  const expectedCashCents =
    openingCashCents + cashAmounts.salesCents - cashAmounts.expensesCents

  return {
    expectedCashCents,
    differenceCents: countedCashCents - expectedCashCents,
  }
}

export function getDailyCloseStatus(closedAt: string | null): DailyCloseStatus {
  return closedAt ? 'closed' : 'open'
}

function assertNonNegativeCents(value: number, label: string) {
  if (!Number.isSafeInteger(value) || value < 0)
    throw new TypeError(`${label} debe ser un entero no negativo en centavos.`)
}
