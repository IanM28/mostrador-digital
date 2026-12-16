import { describe, expect, it } from 'vitest'
import {
  calculateCashDaySummary,
  calculateCashSummaryFromRows,
  summarizeEntriesByDate,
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
        sales_channel: 'local',
      }),
      createEntry({
        id: 'mp-sale',
        kind: 'venta',
        amount_cents: 4_500_000,
        payment_method: 'mercado_pago',
        sales_channel: 'mayorista',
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
        category: 'insumos',
      }),
      createEntry({
        id: 'mp-expense',
        kind: 'egreso',
        amount_cents: 3_000_000,
        payment_method: 'mercado_pago',
        category: 'mercaderia',
      }),
      createEntry({
        id: 'salary-expense',
        kind: 'egreso',
        amount_cents: 500_000,
        payment_method: 'tarjeta',
        category: 'sueldos',
      }),
    ])

    expect(summary.totalSalesCents).toBe(14_000_000)
    expect(summary.totalExpensesCents).toBe(3_700_000)
    expect(summary.netBalanceCents).toBe(10_300_000)
    expect(summary.byPaymentMethod.efectivo.netCents).toBe(7_800_000)
    expect(summary.byPaymentMethod.mercado_pago.netCents).toBe(1_500_000)
    expect(summary.byPaymentMethod.tarjeta.netCents).toBe(1_000_000)
    expect(summary.expensesByCategory.mercaderia).toBe(3_000_000)
    expect(summary.expensesByCategory.insumos).toBe(200_000)
    expect(summary.expensesByCategory.sueldos).toBe(500_000)
    expect(summary.salesByChannel.local).toBe(9_500_000)
    expect(summary.salesByChannel.mayorista).toBe(4_500_000)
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
        kind: 'venta',
        amount_cents: 80_000,
        payment_method: 'efectivo',
        sales_channel: 'mayorista',
        voided_at: '2026-12-08T15:00:00Z',
      }),
    ])

    expect(summary.totalSalesCents).toBe(100_000)
    expect(summary.totalExpensesCents).toBe(0)
    expect(summary.byPaymentMethod.efectivo.netCents).toBe(100_000)
    expect(summary.expensesByCategory.insumos).toBe(0)
    expect(summary.salesByChannel.local).toBe(100_000)
    expect(summary.salesByChannel.mayorista).toBe(0)
  })

  it('devuelve todos los desgloses en cero para un día vacío', () => {
    const summary = calculateCashDaySummary([])

    expect(summary.totalSalesCents).toBe(0)
    expect(summary.netBalanceCents).toBe(0)
    expect(summary.byPaymentMethod.mercado_pago.netCents).toBe(0)
    expect(summary.expensesByCategory.mercaderia).toBe(0)
  })

  it('suma una carga desde Cierres como cualquier movimiento activo', () => {
    const summary = calculateCashDaySummary([
      createEntry({
        id: 'close-adjustment',
        kind: 'venta',
        amount_cents: 250_000,
        payment_method: 'efectivo',
        source: 'close_adjustment',
        source_reason: 'Venta omitida',
      }),
    ])

    expect(summary.totalSalesCents).toBe(250_000)
    expect(summary.byPaymentMethod.efectivo.netCents).toBe(250_000)
  })

  it('calcula un período desde las filas agregadas por la base', () => {
    const summary = calculateCashSummaryFromRows([
      {
        kind: 'venta',
        payment_method: 'efectivo',
        category: null,
        sales_channel: 'local',
        total_cents: 2_000_000,
      },
      {
        kind: 'egreso',
        payment_method: 'efectivo',
        category: 'insumos',
        sales_channel: null,
        total_cents: 300_000,
      },
      {
        kind: 'venta',
        payment_method: 'mercado_pago',
        category: null,
        sales_channel: 'mayorista',
        total_cents: 1_000_000,
      },
    ])

    expect(summary.totalSalesCents).toBe(3_000_000)
    expect(summary.totalExpensesCents).toBe(300_000)
    expect(summary.netBalanceCents).toBe(2_700_000)
    expect(summary.byPaymentMethod.efectivo.netCents).toBe(1_700_000)
    expect(summary.expensesByCategory.insumos).toBe(300_000)
    expect(summary.salesByChannel.local).toBe(2_000_000)
    expect(summary.salesByChannel.mayorista).toBe(1_000_000)
  })

  it('agrupa resúmenes diarios dentro de un rango y excluye anulados', () => {
    const summaries = summarizeEntriesByDate([
      createEntry({
        id: 'day-one',
        business_date: '2026-12-07',
        kind: 'venta',
        amount_cents: 100_000,
        payment_method: 'efectivo',
      }),
      createEntry({
        id: 'day-two',
        business_date: '2026-12-08',
        kind: 'egreso',
        amount_cents: 30_000,
        payment_method: 'tarjeta',
        category: 'insumos',
      }),
      createEntry({
        id: 'voided-day-two',
        business_date: '2026-12-08',
        kind: 'venta',
        amount_cents: 500_000,
        payment_method: 'tarjeta',
        voided_at: '2026-12-08T19:00:00Z',
      }),
    ])

    expect(summaries['2026-12-07'].netBalanceCents).toBe(100_000)
    expect(summaries['2026-12-08'].netBalanceCents).toBe(-30_000)
  })
})

function createEntry(
  overrides: Partial<CashEntry> & Pick<CashEntry, 'id' | 'kind' | 'amount_cents' | 'payment_method'>,
): CashEntry {
  return {
    business_date: '2026-12-08',
    category: null,
    note: null,
    source: 'cash_day',
    source_reason: null,
    occurred_at: '2026-12-08T12:00:00Z',
    voided_at: null,
    void_reason: null,
    ...overrides,
    sales_channel:
      overrides.sales_channel ?? (overrides.kind === 'venta' ? 'local' : null),
  }
}
