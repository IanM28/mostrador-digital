import { describe, expect, it } from 'vitest'
import {
  businessDateAtConfiguredHour,
  prepareCloseAdjustment,
  prepareEntryUpdate,
  prepareVoidReason,
} from './entry-mutations'

describe('prepareVoidReason', () => {
  it('recorta y conserva el motivo de anulación', () => {
    expect(prepareVoidReason({ reason: '  Carga duplicada  ' })).toEqual({
      value: 'Carga duplicada',
      error: null,
    })
  })

  it('acepta un motivo vacío y rechaza más de 280 caracteres', () => {
    expect(prepareVoidReason({ reason: '   ' }).value).toBeNull()
    expect(prepareVoidReason({ reason: 'a'.repeat(281) }).error).toContain(
      '280',
    )
  })
})

describe('prepareEntryUpdate', () => {
  it('prepara una venta y envía la fecha a las 12:00 de Argentina', () => {
    const result = prepareEntryUpdate({
      draft: {
        kind: 'venta',
        amount: '12500,50',
        paymentMethod: 'mercado_pago',
        category: 'mercaderia',
        note: '  Pedido corregido  ',
        businessDate: '2026-12-09',
      },
    })

    expect(result).toEqual({
      value: {
        amountCents: 1_250_050,
        paymentMethod: 'mercado_pago',
        category: null,
        note: 'Pedido corregido',
        businessDate: '2026-12-09',
        occurredAt: '2026-12-09T15:00:00.000Z',
      },
      error: null,
    })
  })

  it('exige categoría solamente para egresos', () => {
    const result = prepareEntryUpdate({
      draft: {
        kind: 'egreso',
        amount: '2000',
        paymentMethod: 'efectivo',
        category: null,
        note: '',
        businessDate: '2026-12-09',
      },
    })

    expect(result.value).toBeNull()
    expect(result.error).toContain('categoría')
  })
})

describe('businessDateAtConfiguredHour', () => {
  it('usa mediodía ART sin depender de la zona local del dispositivo', () => {
    expect(
      businessDateAtConfiguredHour({ businessDate: '2026-07-15' }),
    ).toBe('2026-07-15T15:00:00.000Z')
  })
})

describe('prepareCloseAdjustment', () => {
  const entryInput = {
    kind: 'venta' as const,
    amountCents: 1_250_000,
    paymentMethod: 'efectivo' as const,
    category: null,
    salesChannel: 'mayorista' as const,
    note: '  Pedido mayorista  ',
  }

  it('prepara una carga trazable para un día abierto', () => {
    expect(
      prepareCloseAdjustment({
        input: entryInput,
        businessDate: '2026-12-10',
        justification: '  Me olvidé de cargar la venta  ',
        isClosed: false,
        hasPermission: true,
      }),
    ).toEqual({
      value: {
        ...entryInput,
        note: 'Pedido mayorista',
        source: 'close_adjustment',
        sourceReason: 'Me olvidé de cargar la venta',
        occurredAt: '2026-12-10T15:00:00.000Z',
      },
      error: null,
    })
  })

  it('exige una justificación no vacía', () => {
    const result = prepareCloseAdjustment({
      input: entryInput,
      businessDate: '2026-12-10',
      justification: '   ',
      isClosed: false,
      hasPermission: true,
    })

    expect(result.value).toBeNull()
    expect(result.error).toContain('justificación')
  })

  it('rechaza cargas en un día cerrado o sin permiso', () => {
    expect(
      prepareCloseAdjustment({
        input: entryInput,
        businessDate: '2026-12-10',
        justification: 'Venta omitida',
        isClosed: true,
        hasPermission: true,
      }).error,
    ).toContain('cerrada')

    expect(
      prepareCloseAdjustment({
        input: entryInput,
        businessDate: '2026-12-10',
        justification: 'Venta omitida',
        isClosed: false,
        hasPermission: false,
      }).error,
    ).toContain('permiso')
  })

  it('respeta el límite centralizado de la justificación', () => {
    expect(
      prepareCloseAdjustment({
        input: entryInput,
        businessDate: '2026-12-10',
        justification: 'a'.repeat(281),
        isClosed: false,
        hasPermission: true,
      }).error,
    ).toContain('280')
  })
})
