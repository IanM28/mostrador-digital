import { describe, expect, it } from 'vitest'
import { calculateCashSummaryFromRows } from '../domain/cash-day-summary'
import { buildPeriodCsv } from './csv'

describe('buildPeriodCsv', () => {
  it('exporta días y desgloses en centavos sin recalcular los totales', () => {
    const summary = calculateCashSummaryFromRows([
      {
        kind: 'venta',
        payment_method: 'efectivo',
        category: null,
        sales_channel: 'local',
        total_cents: 8_000_000,
      },
      {
        kind: 'egreso',
        payment_method: 'efectivo',
        category: 'insumos',
        sales_channel: null,
        total_cents: 200_000,
      },
    ])

    const csv = buildPeriodCsv({
      dailyTotals: [
        {
          businessDate: '2026-12-09',
          salesCents: 8_000_000,
          expensesCents: 200_000,
        },
      ],
      summary,
    })

    expect(csv.startsWith('\uFEFFfecha;')).toBe(true)
    expect(csv).toContain('2026-12-09;8000000;200000')
    expect(csv).toContain('Efectivo;8000000;200000;7800000')
    expect(csv).toContain('Ventas local;8000000')
    expect(csv).toContain('Ventas mayorista;0')
    expect(csv).toContain('Mercadería / Proveedores;0')
    expect(csv).toContain('Gastos de insumos;200000')
    expect(csv).toContain('Sueldos;0')
    expect(csv).toContain('resultado_caja;8000000;200000;7800000')
  })

  it('escapa etiquetas con separadores', () => {
    const summary = calculateCashSummaryFromRows([])
    const csv = buildPeriodCsv({ dailyTotals: [], summary })

    expect(csv).toContain('Mercado Pago / Transferencia / QR;0;0;0')
  })
})
