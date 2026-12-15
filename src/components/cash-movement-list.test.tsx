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
})
