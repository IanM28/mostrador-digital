import { describe, expect, it } from 'vitest'
import { getAnchoredPeriodRange, getPeriodRange } from './periods'

describe('getPeriodRange', () => {
  it('devuelve hoy con bordes inclusivos', () => {
    expect(getPeriodRange({ period: 'hoy', today: '2026-12-07' })).toEqual({
      from: '2026-12-07',
      to: '2026-12-07',
    })
  })

  it('calcula ayer al cruzar de año', () => {
    expect(getPeriodRange({ period: 'ayer', today: '2026-01-01' })).toEqual({
      from: '2025-12-31',
      to: '2025-12-31',
    })
  })

  it('calcula una semana que cruza de mes', () => {
    expect(getPeriodRange({ period: 'semana', today: '2026-12-02' })).toEqual({
      from: '2026-11-30',
      to: '2026-12-02',
    })
  })

  it('empieza la semana en el mismo día cuando hoy es lunes', () => {
    expect(getPeriodRange({ period: 'semana', today: '2026-12-07' })).toEqual({
      from: '2026-12-07',
      to: '2026-12-07',
    })
  })

  it('calcula mes y año hasta hoy', () => {
    expect(getPeriodRange({ period: 'mes', today: '2026-01-01' })).toEqual({
      from: '2026-01-01',
      to: '2026-01-01',
    })
    expect(getPeriodRange({ period: 'anio', today: '2026-01-01' })).toEqual({
      from: '2026-01-01',
      to: '2026-01-01',
    })
  })

  it('conserva un rango inclusivo válido', () => {
    expect(
      getPeriodRange({
        period: 'rango',
        today: '2026-12-07',
        range: { from: '2026-11-01', to: '2026-11-30' },
      }),
    ).toEqual({ from: '2026-11-01', to: '2026-11-30' })
  })

  it('rechaza fechas o rangos inválidos', () => {
    expect(() => getPeriodRange({ period: 'hoy', today: '2026-02-30' })).toThrow(
      'Fecha inválida',
    )
    expect(() =>
      getPeriodRange({
        period: 'rango',
        today: '2026-12-07',
        range: { from: '2026-12-08', to: '2026-12-07' },
      }),
    ).toThrow('La fecha desde')
  })
})

describe('getAnchoredPeriodRange', () => {
  it('devuelve una fecha exacta para el período diario', () => {
    expect(
      getAnchoredPeriodRange({
        period: 'hoy',
        anchorDate: '2026-11-18',
        maximumDate: '2026-12-09',
      }),
    ).toEqual({ from: '2026-11-18', to: '2026-11-18' })
  })

  it('devuelve la semana completa de lunes a domingo', () => {
    expect(
      getAnchoredPeriodRange({
        period: 'semana',
        anchorDate: '2026-11-18',
        maximumDate: '2026-12-09',
      }),
    ).toEqual({ from: '2026-11-16', to: '2026-11-22' })
  })

  it('devuelve el mes y año completos para fechas históricas', () => {
    expect(
      getAnchoredPeriodRange({
        period: 'mes',
        anchorDate: '2026-02-10',
        maximumDate: '2026-12-09',
      }),
    ).toEqual({ from: '2026-02-01', to: '2026-02-28' })

    expect(
      getAnchoredPeriodRange({
        period: 'anio',
        anchorDate: '2025-06-10',
        maximumDate: '2026-12-09',
      }),
    ).toEqual({ from: '2025-01-01', to: '2025-12-31' })
  })

  it('corta el período actual en la fecha máxima del servidor', () => {
    expect(
      getAnchoredPeriodRange({
        period: 'semana',
        anchorDate: '2026-12-09',
        maximumDate: '2026-12-09',
      }),
    ).toEqual({ from: '2026-12-07', to: '2026-12-09' })

    expect(
      getAnchoredPeriodRange({
        period: 'anio',
        anchorDate: '2026-12-09',
        maximumDate: '2026-12-09',
      }),
    ).toEqual({ from: '2026-01-01', to: '2026-12-09' })
  })

  it('rechaza una fecha futura', () => {
    expect(() =>
      getAnchoredPeriodRange({
        period: 'hoy',
        anchorDate: '2026-12-10',
        maximumDate: '2026-12-09',
      }),
    ).toThrow('posterior a hoy')
  })
})
