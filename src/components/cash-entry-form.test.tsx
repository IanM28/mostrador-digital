import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CashEntryForm } from './cash-entry-form'

describe('CashEntryForm para Cierres', () => {
  it('muestra la fecha fija y exige una justificación', () => {
    const markup = renderToStaticMarkup(
      <CashEntryForm
        businessDate="2026-12-10"
        isClosed={false}
        isSubmitting={false}
        onSubmit={async () => true}
        requiresJustification
        title="Agregar movimiento pendiente"
      />,
    )

    expect(markup).toContain('Agregar movimiento pendiente')
    expect(markup).toContain('Fecha del movimiento')
    expect(markup).toContain('Justificación obligatoria')
  })

  it('deshabilita la carga cuando el día está cerrado', () => {
    const markup = renderToStaticMarkup(
      <CashEntryForm
        businessDate="2026-12-10"
        isClosed
        isSubmitting={false}
        onSubmit={async () => true}
        requiresJustification
      />,
    )

    expect(markup).toContain('Caja cerrada')
    expect(markup).toContain('disabled')
  })
})
