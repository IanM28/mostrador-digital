import { describe, expect, it } from 'vitest'
import {
  calculateCashDaySummary,
  type CashEntry,
} from './cash-day-summary'

describe('calculateCashDaySummary', () => {
  it('calcula ventas, egresos, balance y desgloses del día', () => {
    const summary = calculateCashDaySummary([
      createEntry({
        id: 'cash-sale',
        kind: 'venta',
        amount_cents: 8_000_000,
        payment_method: 'efectivo',
      }),
      createEntry({
        id: 'mp-sale',
        kind: 'venta',
        amount_cents: 4_500_000,
        payment_method: 'mercado_pago',
      }),
      createEntry({
        id: 'card-sale',
        kind: 'venta',
        amount_cents: 1_500_000,
        payment_method: 'tarjeta',
      }),
      createEntry({
        id: 'cash-expense',
        kind: 'egreso',
        amount_cents: 200_000,
        payment_method: 'efectivo',
        category: 'operativo',
      }),
      createEntry({
        id: 'mp-expense',
        kind: 'egreso',
        amount_cents: 3_000_000,
        payment_method: 'mercado_pago',
        category: 'mercaderia',
      }),
    ])

    expect(summary.totalSalesCents).toBe(14_000_000)
    expect(summary.totalExpensesCents).toBe(3_200_000)
    expect(summary.netBalanceCents).toBe(10_800_000)
    expect(summary.byPaymentMethod.efectivo.netCents).toBe(7_800_000)
    expect(summary.byPaymentMethod.mercado_pago.netCents).toBe(1_500_000)
    expect(summary.byPaymentMethod.tarjeta.netCents).toBe(1_500_000)
    expect(summary.expensesByCategory.mercaderia).toBe(3_000_000)
    expect(summary.expensesByCategory.operativo).toBe(200_000)
  })

  it('excluye los movimientos anulados de todos los totales', () => {
    const summary = calculateCashDaySummary([
      createEntry({
        id: 'active',
        kind: 'venta',
        amount_cents: 100_000,
        payment_method: 'efectivo',
      }),
      createEntry({
        id: 'voided',
        kind: 'egreso',
        amount_cents: 80_000,
        payment_method: 'efectivo',
        category: 'operativo',
        voided_at: '2026-12-08T15:00:00Z',
      }),
    ])

    expect(summary.totalSalesCents).toBe(100_000)
    expect(summary.totalExpensesCents).toBe(0)
    expect(summary.byPaymentMethod.efectivo.netCents).toBe(100_000)
    expect(summary.expensesByCategory.operativo).toBe(0)
  })

  it('devuelve todos los desgloses en cero para un día vacío', () => {
    const summary = calculateCashDaySummary([])

    expect(summary.totalSalesCents).toBe(0)
    expect(summary.netBalanceCents).toBe(0)
    expect(summary.byPaymentMethod.mercado_pago.netCents).toBe(0)
    expect(summary.expensesByCategory.mercaderia).toBe(0)
  })
})

function createEntry(
  overrides: Partial<CashEntry> & Pick<CashEntry, 'id' | 'kind' | 'amount_cents' | 'payment_method'>,
): CashEntry {
  return {
    category: null,
    note: null,
    occurred_at: '2026-12-08T12:00:00Z',
    voided_at: null,
    void_reason: null,
    ...overrides,
  }
}
