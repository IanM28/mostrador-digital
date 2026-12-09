export type ChangeStatus = 'change' | 'exact' | 'shortfall'

export interface ChangeCalculation {
  status: ChangeStatus
  amountCents: number
}

interface CalculateChangeInput {
  totalCents: number
  paidCents: number
}

export function calculateChange({
  totalCents,
  paidCents,
}: CalculateChangeInput): ChangeCalculation {
  if (!Number.isSafeInteger(totalCents) || totalCents <= 0)
    throw new TypeError('El total debe ser un entero positivo en centavos.')

  if (!Number.isSafeInteger(paidCents) || paidCents < 0)
    throw new TypeError('El pago debe ser un entero no negativo en centavos.')

  const differenceCents = paidCents - totalCents

  if (differenceCents > 0)
    return { status: 'change', amountCents: differenceCents }

  if (differenceCents === 0)
    return { status: 'exact', amountCents: 0 }

  return { status: 'shortfall', amountCents: Math.abs(differenceCents) }
}
