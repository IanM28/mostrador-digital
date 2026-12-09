import { shopConfig } from '../config/shopConfig'
import type { CashSummary } from './cash-day-summary'

export type DailyCloseStatus = 'open' | 'closed'

interface CalculateDailyCloseInput {
  openingCashCents: number
  countedCashCents: number
  summary: CashSummary
}

interface CalculateExpectedCashInput {
  openingCashCents: number
  summary: CashSummary
}

interface CalculateDifferenceInput {
  countedCashCents: number
  expectedCashCents: number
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
  const expectedCashCents = calculateExpectedCash({
    openingCashCents,
    summary,
  })

  return {
    expectedCashCents,
    differenceCents: calculateDifference({
      countedCashCents,
      expectedCashCents,
    }),
  }
}

export function calculateExpectedCash({
  openingCashCents,
  summary,
}: CalculateExpectedCashInput): number {
  assertNonNegativeCents(openingCashCents, 'El fondo inicial')

  const cashAmounts = summary.byPaymentMethod[shopConfig.cashPaymentMethod]

  return openingCashCents + cashAmounts.salesCents - cashAmounts.expensesCents
}

export function calculateDifference({
  countedCashCents,
  expectedCashCents,
}: CalculateDifferenceInput): number {
  assertNonNegativeCents(countedCashCents, 'El efectivo contado')
  assertSafeCents(expectedCashCents, 'El efectivo esperado')

  return countedCashCents - expectedCashCents
}

export function getDailyCloseStatus(closedAt: string | null): DailyCloseStatus {
  return closedAt ? 'closed' : 'open'
}

function assertNonNegativeCents(value: number, label: string) {
  if (!Number.isSafeInteger(value) || value < 0)
    throw new TypeError(`${label} debe ser un entero no negativo en centavos.`)
}

function assertSafeCents(value: number, label: string) {
  if (!Number.isSafeInteger(value))
    throw new TypeError(`${label} debe ser un entero seguro en centavos.`)
}
