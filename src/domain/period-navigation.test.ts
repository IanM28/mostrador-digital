import { describe, expect, it } from 'vitest'
import {
  buildMonthCalendar,
  fillDailyTotals,
  shiftPeriodDate,
} from './period-navigation'

describe('shiftPeriodDate', () => {
  it('desplaza días y semanas', () => {
    expect(
      shiftPeriodDate({
        date: '2026-12-09',
        period: 'hoy',
        direction: -1,
        maximumDate: '2026-12-09',
      }),
    ).toBe('2026-12-08')

    expect(
      shiftPeriodDate({
        date: '2026-12-02',
        period: 'semana',
        direction: 1,
        maximumDate: '2026-12-20',
      }),
    ).toBe('2026-12-09')
  })

  it('desplaza meses y años conservando un día válido', () => {
    expect(
      shiftPeriodDate({
        date: '2026-03-31',
        period: 'mes',
        direction: -1,
        maximumDate: '2026-12-09',
      }),
    ).toBe('2026-02-28')

    expect(
      shiftPeriodDate({
        date: '2024-02-29',
        period: 'anio',
        direction: 1,
        maximumDate: '2026-12-09',
      }),
    ).toBe('2025-02-28')
  })

  it('no permite avanzar más allá de la fecha del servidor', () => {
    expect(
      shiftPeriodDate({
        date: '2026-12-08',
        period: 'semana',
        direction: 1,
        maximumDate: '2026-12-09',
      }),
    ).toBe('2026-12-09')
  })
})

describe('fillDailyTotals', () => {
  it('completa días sin movimientos y calcula el balance', () => {
    expect(
      fillDailyTotals({
        from: '2026-12-07',
        to: '2026-12-09',
        totals: [
          {
            businessDate: '2026-12-07',
            salesCents: 500_000,
            expensesCents: 100_000,
          },
          {
            businessDate: '2026-12-09',
            salesCents: 0,
            expensesCents: 50_000,
          },
        ],
      }),
    ).toEqual([
      {
        businessDate: '2026-12-07',
        salesCents: 500_000,
        expensesCents: 100_000,
        netCents: 400_000,
      },
      {
        businessDate: '2026-12-08',
        salesCents: 0,
        expensesCents: 0,
        netCents: 0,
      },
      {
        businessDate: '2026-12-09',
        salesCents: 0,
        expensesCents: 50_000,
        netCents: -50_000,
      },
    ])
  })
})

describe('buildMonthCalendar', () => {
  it('alinea la grilla en lunes y marca fechas futuras', () => {
    const calendar = buildMonthCalendar({
      monthDate: '2026-12-09',
      maximumDate: '2026-12-09',
    })

    expect(calendar).toHaveLength(35)
    expect(calendar[0]).toBeNull()
    expect(calendar[1]?.date).toBe('2026-12-01')
    expect(calendar[9]).toEqual({
      date: '2026-12-09',
      dayNumber: 9,
      isFuture: false,
    })
    expect(calendar[10]?.isFuture).toBe(true)
  })

  it('agrega espacios iniciales para un mes que no comienza en lunes', () => {
    const calendar = buildMonthCalendar({
      monthDate: '2026-11-15',
      maximumDate: '2026-12-09',
    })

    expect(calendar.slice(0, 6)).toEqual([
      null,
      null,
      null,
      null,
      null,
      null,
    ])
    expect(calendar[6]?.date).toBe('2026-11-01')
  })
})
