import { describe, expect, it } from 'vitest'
import { calculateChange } from './change-calculator'

describe('calculateChange', () => {
  it('calcula el vuelto cuando el pago supera el total', () => {
    expect(
      calculateChange({
        totalCents: 1_250_000,
        paidCents: 2_000_000,
      }),
    ).toEqual({
      status: 'change',
      amountCents: 750_000,
    })
  })

  it('indica plata justa cuando el pago coincide con el total', () => {
    expect(
      calculateChange({
        totalCents: 1_250_050,
        paidCents: 1_250_050,
      }),
    ).toEqual({
      status: 'exact',
      amountCents: 0,
    })
  })

  it('calcula cuánto falta cuando el pago es menor al total', () => {
    expect(
      calculateChange({
        totalCents: 1_250_000,
        paidCents: 1_000_000,
      }),
    ).toEqual({
      status: 'shortfall',
      amountCents: 250_000,
    })
  })

  it.each([
    { totalCents: 0, paidCents: 100 },
    { totalCents: -100, paidCents: 100 },
    { totalCents: 100.5, paidCents: 100 },
    { totalCents: 100, paidCents: -1 },
  ])('rechaza montos inválidos: %o', (input) => {
    expect(() => calculateChange(input)).toThrow(TypeError)
  })
})
