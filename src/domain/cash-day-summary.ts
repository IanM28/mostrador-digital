import type { Database } from '../lib/database.types'

export type EntryKind = Database['public']['Enums']['entry_kind']
export type ExpenseCategory = Database['public']['Enums']['expense_category']
export type PaymentMethod = Database['public']['Enums']['payment_method']
export type SalesChannel = Database['public']['Enums']['sales_channel']
export type EntrySource = Database['public']['Enums']['entry_source']

export interface CashEntry {
  id: string
  business_date: string
  kind: EntryKind
  amount_cents: number
  payment_method: PaymentMethod
  category: ExpenseCategory | null
  sales_channel: SalesChannel | null
  note: string | null
  source: EntrySource
  source_reason: string | null
  occurred_at: string
  voided_at: string | null
  void_reason: string | null
}

interface AmountBreakdown {
  salesCents: number
  expensesCents: number
  netCents: number
}

export interface CashSummary {
  totalSalesCents: number
  totalExpensesCents: number
  netBalanceCents: number
  salesByChannel: Record<SalesChannel, number>
  byPaymentMethod: Record<PaymentMethod, AmountBreakdown>
  expensesByCategory: Record<ExpenseCategory, number>
}

export type CashDaySummary = CashSummary

export interface PeriodSummaryRow {
  kind: EntryKind
  payment_method: PaymentMethod
  category: ExpenseCategory | null
  sales_channel: SalesChannel | null
  total_cents: number
}

export function calculateCashSummary(entries: CashEntry[]): CashSummary {
  const summary = createEmptySummary()

  for (const entry of entries) {
    if (entry.voided_at) continue

    const paymentSummary = summary.byPaymentMethod[entry.payment_method]

    if (entry.kind === 'venta') {
      summary.totalSalesCents += entry.amount_cents
      paymentSummary.salesCents += entry.amount_cents
      if (entry.sales_channel)
        summary.salesByChannel[entry.sales_channel] += entry.amount_cents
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

export function calculateCashDaySummary(entries: CashEntry[]): CashSummary {
  return calculateCashSummary(entries)
}

export function calculateCashSummaryFromRows(
  rows: PeriodSummaryRow[],
): CashSummary {
  const summary = createEmptySummary()

  for (const row of rows) {
    const paymentSummary = summary.byPaymentMethod[row.payment_method]

    if (row.kind === 'venta') {
      summary.totalSalesCents += row.total_cents
      paymentSummary.salesCents += row.total_cents
      if (row.sales_channel)
        summary.salesByChannel[row.sales_channel] += row.total_cents
    }

    if (row.kind === 'egreso') {
      summary.totalExpensesCents += row.total_cents
      paymentSummary.expensesCents += row.total_cents

      if (row.category)
        summary.expensesByCategory[row.category] += row.total_cents
    }

    paymentSummary.netCents =
      paymentSummary.salesCents - paymentSummary.expensesCents
  }

  summary.netBalanceCents =
    summary.totalSalesCents - summary.totalExpensesCents

  return summary
}

export function summarizeEntriesByDate(
  entries: CashEntry[],
): Record<string, CashSummary> {
  const entriesByDate = new Map<string, CashEntry[]>()

  for (const entry of entries) {
    const dateEntries = entriesByDate.get(entry.business_date) ?? []
    dateEntries.push(entry)
    entriesByDate.set(entry.business_date, dateEntries)
  }

  return Object.fromEntries(
    [...entriesByDate.entries()].map(([businessDate, dateEntries]) => [
      businessDate,
      calculateCashSummary(dateEntries),
    ]),
  )
}

function createEmptySummary(): CashSummary {
  return {
    totalSalesCents: 0,
    totalExpensesCents: 0,
    netBalanceCents: 0,
    salesByChannel: {
      local: 0,
      mayorista: 0,
    },
    byPaymentMethod: {
      efectivo: createEmptyBreakdown(),
      mercado_pago: createEmptyBreakdown(),
      tarjeta: createEmptyBreakdown(),
    },
    expensesByCategory: {
      mercaderia: 0,
      insumos: 0,
      sueldos: 0,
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
