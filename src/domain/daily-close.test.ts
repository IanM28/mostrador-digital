import { describe, expect, it } from 'vitest'
import { calculateCashSummaryFromRows } from './cash-day-summary'
import {
  calculateDailyClose,
  calculateDifference,
  calculateExpectedCash,
  getDailyCloseStatus,
} from './daily-close'

describe('calculateDailyClose', () => {
  it('calcula esperado y diferencia usando solo movimientos en efectivo', () => {
    const summary = calculateCashSummaryFromRows([
      {
        kind: 'venta',
        payment_method: 'efectivo',
        category: null,
        sales_channel: 'local',
        total_cents: 8_000_000,
      },
      {
        kind: 'venta',
        payment_method: 'mercado_pago',
        category: null,
        sales_channel: 'mayorista',
        total_cents: 4_500_000,
      },
      {
        kind: 'venta',
        payment_method: 'tarjeta',
        category: null,
        sales_channel: 'local',
        total_cents: 1_500_000,
      },
      {
        kind: 'egreso',
        payment_method: 'efectivo',
        category: 'insumos',
        sales_channel: null,
        total_cents: 200_000,
      },
      {
        kind: 'egreso',
        payment_method: 'mercado_pago',
        category: 'mercaderia',
        sales_channel: null,
        total_cents: 3_000_000,
      },
    ])

    expect(
      calculateDailyClose({
        openingCashCents: 2_000_000,
        countedCashCents: 9_750_000,
        summary,
      }),
    ).toEqual({
      expectedCashCents: 9_800_000,
      differenceCents: -50_000,
    })
  })

  it('rechaza fondo o contado negativos y valores no enteros', () => {
    const summary = calculateCashSummaryFromRows([])

    expect(() =>
      calculateDailyClose({
        openingCashCents: -1,
        countedCashCents: 0,
        summary,
      }),
    ).toThrow(TypeError)

    expect(() =>
      calculateDailyClose({
        openingCashCents: 0,
        countedCashCents: 1.5,
        summary,
      }),
    ).toThrow(TypeError)
  })

  it('permite calcular el esperado antes de ingresar el contado', () => {
    const summary = calculateCashSummaryFromRows([
      {
        kind: 'venta',
        payment_method: 'efectivo',
        category: null,
        sales_channel: 'local',
        total_cents: 500_000,
      },
      {
        kind: 'egreso',
        payment_method: 'efectivo',
        category: 'insumos',
        sales_channel: null,
        total_cents: 100_000,
      },
    ])

    const expectedCashCents = calculateExpectedCash({
      openingCashCents: 200_000,
      summary,
    })

    expect(expectedCashCents).toBe(600_000)
    expect(
      calculateDifference({
        countedCashCents: 590_000,
        expectedCashCents,
      }),
    ).toBe(-10_000)
  })

  it('permite cerrar un día sin movimientos en cero', () => {
    expect(
      calculateDailyClose({
        openingCashCents: 0,
        countedCashCents: 0,
        summary: calculateCashSummaryFromRows([]),
      }),
    ).toEqual({
      expectedCashCents: 0,
      differenceCents: 0,
    })
  })
})

describe('getDailyCloseStatus', () => {
  it('distingue una caja abierta de una cerrada', () => {
    expect(getDailyCloseStatus(null)).toBe('open')
    expect(getDailyCloseStatus('2026-12-09T15:00:00Z')).toBe('closed')
  })
})
