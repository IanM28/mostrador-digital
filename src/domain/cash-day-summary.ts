import type { Database } from '../lib/database.types'

export type EntryKind = Database['public']['Enums']['entry_kind']
export type ExpenseCategory = Database['public']['Enums']['expense_category']
export type PaymentMethod = Database['public']['Enums']['payment_method']

export interface CashEntry {
  id: string
  kind: EntryKind
  amount_cents: number
  payment_method: PaymentMethod
  category: ExpenseCategory | null
  note: string | null
  occurred_at: string
  voided_at: string | null
  void_reason: string | null
}

interface AmountBreakdown {
  salesCents: number
  expensesCents: number
  netCents: number
}

export interface CashDaySummary {
  totalSalesCents: number
  totalExpensesCents: number
  netBalanceCents: number
  byPaymentMethod: Record<PaymentMethod, AmountBreakdown>
  expensesByCategory: Record<ExpenseCategory, number>
}

export function calculateCashDaySummary(entries: CashEntry[]): CashDaySummary {
  const summary = createEmptySummary()

  for (const entry of entries) {
    if (entry.voided_at) continue

    const paymentSummary = summary.byPaymentMethod[entry.payment_method]

    if (entry.kind === 'venta') {
      summary.totalSalesCents += entry.amount_cents
      paymentSummary.salesCents += entry.amount_cents
    }

    if (entry.kind === 'egreso') {
      summary.totalExpensesCents += entry.amount_cents
      paymentSummary.expensesCents += entry.amount_cents

      if (entry.category)
        summary.expensesByCategory[entry.category] += entry.amount_cents
    }

    paymentSummary.netCents =
      paymentSummary.salesCents - paymentSummary.expensesCents
  }

  summary.netBalanceCents =
    summary.totalSalesCents - summary.totalExpensesCents

  return summary
}

function createEmptySummary(): CashDaySummary {
  return {
    totalSalesCents: 0,
    totalExpensesCents: 0,
    netBalanceCents: 0,
    byPaymentMethod: {
      efectivo: createEmptyBreakdown(),
      mercado_pago: createEmptyBreakdown(),
      tarjeta: createEmptyBreakdown(),
    },
    expensesByCategory: {
      mercaderia: 0,
      operativo: 0,
    },
  }
}

function createEmptyBreakdown(): AmountBreakdown {
  return {
    salesCents: 0,
    expensesCents: 0,
    netCents: 0,
  }
}
