import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CashMovementList } from './cash-movement-list'

describe('CashMovementList', () => {
  it('orienta hacia la primera venta cuando el día está vacío', () => {
    const markup = renderToStaticMarkup(<CashMovementList entries={[]} />)

    expect(markup).toContain('Todavía no hay movimientos.')
    expect(markup).toContain(
      'La primera venta se carga en Registrar movimiento.',
    )
  })

  it('muestra el origen y la justificación de una carga desde Cierres', () => {
    const markup = renderToStaticMarkup(
      <CashMovementList
        entries={[
          {
            id: 'close-adjustment',
            business_date: '2026-12-10',
            kind: 'venta',
            amount_cents: 500_000,
            payment_method: 'efectivo',
            category: null,
            sales_channel: 'mayorista',
            note: null,
            source: 'close_adjustment',
            source_reason: 'Me olvidé de cargar la venta mayorista',
            occurred_at: '2026-12-10T15:00:00.000Z',
            voided_at: null,
            void_reason: null,
          },
        ]}
      />,
    )

    expect(markup).toContain('Cargado desde Cierre')
    expect(markup).toContain('Justificación:')
    expect(markup).toContain('Me olvidé de cargar la venta mayorista')
  })
})
