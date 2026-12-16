import { describe, expect, it } from 'vitest'
import {
  calculateCashSummaryFromRows,
  type CashEntry,
} from './cash-day-summary'
import { prepareHistoryPrintReport } from './history-print-report'

describe('prepareHistoryPrintReport', () => {
  it('agrupa un mes por semanas y conserva importes en centavos', () => {
    const report = prepareHistoryPrintReport({
      period: 'mes',
      from: '2026-12-01',
      to: '2026-12-10',
      issuedAt: '2026-12-10T12:00:00Z',
      summary: createSummary(),
      dailyTotals: [
        {
          businessDate: '2026-12-01',
          salesCents: 100_000,
          expensesCents: 20_000,
        },
        {
          businessDate: '2026-12-08',
          salesCents: 300_000,
          expensesCents: 50_000,
        },
      ],
      entries: [],
      totalEntries: 0,
      dailyClose: null,
    })

    expect(report.subperiodTotals).toEqual([
      {
        key: '2026-11-30',
        from: '2026-12-01',
        to: '2026-12-06',
        salesCents: 100_000,
        expensesCents: 20_000,
        netCents: 80_000,
      },
      {
        key: '2026-12-07',
        from: '2026-12-07',
        to: '2026-12-10',
        salesCents: 300_000,
        expensesCents: 50_000,
        netCents: 250_000,
      },
    ])
  })

  it('agrupa un año por meses incluyendo meses sin actividad', () => {
    const report = prepareHistoryPrintReport({
      period: 'anio',
      from: '2026-01-01',
      to: '2026-03-31',
      issuedAt: '2026-04-01T12:00:00Z',
      summary: createSummary(),
      dailyTotals: [
        {
          businessDate: '2026-03-10',
          salesCents: 500_000,
          expensesCents: 100_000,
        },
      ],
      entries: [],
      totalEntries: 0,
      dailyClose: null,
    })

    expect(report.subperiodTotals.map((row) => row.key)).toEqual([
      '2026-01',
      '2026-02',
      '2026-03',
    ])
    expect(report.subperiodTotals[1].netCents).toBe(0)
    expect(report.subperiodTotals[2].netCents).toBe(400_000)
  })

  it('incluye arqueo y solo movimientos activos en un informe diario', () => {
    const activeEntry = createEntry({ id: 'active' })
    const voidedEntry = createEntry({
      id: 'voided',
      voided_at: '2026-12-09T15:00:00Z',
    })
    const dailyClose = {
      closedAt: '2026-12-09T22:00:00Z',
      openingCashCents: 200_000,
      countedCashCents: 1_000_000,
      expectedCashCents: 980_000,
      differenceCents: 20_000,
    }
    const report = prepareHistoryPrintReport({
      period: 'hoy',
      from: '2026-12-09',
      to: '2026-12-09',
      issuedAt: '2026-12-09T23:00:00Z',
      summary: createSummary(),
      dailyTotals: [],
      entries: [activeEntry, voidedEntry],
      totalEntries: 2,
      dailyClose,
    })

    expect(report.entries).toEqual([activeEntry])
    expect(report.dailyClose).toEqual(dailyClose)
  })
})

function createSummary() {
  return calculateCashSummaryFromRows([])
}

function createEntry(overrides: Partial<CashEntry>): CashEntry {
  return {
    id: 'entry',
    business_date: '2026-12-09',
    kind: 'venta',
    amount_cents: 100_000,
    payment_method: 'efectivo',
    category: null,
    note: null,
    source: 'cash_day',
    source_reason: null,
    occurred_at: '2026-12-09T12:00:00Z',
    voided_at: null,
    void_reason: null,
    ...overrides,
    sales_channel:
      overrides.sales_channel ?? (overrides.kind === 'egreso' ? null : 'local'),
  }
}
