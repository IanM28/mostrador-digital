import { describe, expect, it } from 'vitest'
import {
  businessDateAtConfiguredHour,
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
