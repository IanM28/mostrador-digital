import { describe, expect, it } from 'vitest'
import { formatCents, parsePesosToCents } from './money'

describe('parsePesosToCents', () => {
  it.each([
    ['12500', 1_250_000],
    ['12500,5', 1_250_050],
    ['12500,50', 1_250_050],
    ['0', 0],
  ])('convierte %s pesos a centavos', (input, expected) => {
    expect(parsePesosToCents(input)).toBe(expected)
  })

  it.each([
    '',
    '-1',
    '1.000',
    '1,',
    ',50',
    '1,234',
    '1000000000',
    ' 100',
    '100 ',
    'abc',
  ])('rechaza la entrada inválida %j', (input) => {
    expect(parsePesosToCents(input)).toBeNull()
  })
})

describe('formatCents', () => {
  it('formatea pesos enteros sin decimales', () => {
    expect(formatCents(1_250_000)).toBe('$12.500')
  })

  it('formatea los centavos con dos dígitos', () => {
    expect(formatCents(1_250_050)).toBe('$12.500,50')
  })

  it('formatea montos negativos con signo menos tipográfico', () => {
    expect(formatCents(-50_000)).toBe('−$500')
  })
})
