import {
  calculateCashSummaryFromRows,
  type CashEntry,
  type CashSummary,
} from '../domain/cash-day-summary'
import { shopConfig } from '../config/shopConfig'
import type { DailyTotal } from '../domain/period-navigation'
import type { Database } from './database.types'
import { supabase } from './supabase'

export type DailyClose = Database['public']['Tables']['daily_closes']['Row']

interface LoadPeriodReportInput {
  shopId: string
  from: string
  to: string
}

export interface PeriodReport {
  entries: CashEntry[]
  dailyTotals: Omit<DailyTotal, 'netCents'>[]
  summary: CashSummary
  totalEntries: number
}

export async function loadPeriodReport({
  shopId,
  from,
  to,
}: LoadPeriodReportInput): Promise<PeriodReport> {
  const [entriesResult, summaryResult, dailyTotalsResult] = await Promise.all([
    supabase
      .from('entries')
      .select(ENTRY_SELECT, { count: 'exact' })
      .eq('shop_id', shopId)
      .gte('business_date', from)
      .lte('business_date', to)
      .order('occurred_at', { ascending: false })
      .limit(shopConfig.movementDetailLimit),
    supabase.rpc('period_summary', {
      p_shop: shopId,
      p_from: from,
      p_to: to,
    }),
    supabase.rpc('daily_totals', {
      p_shop: shopId,
      p_from: from,
      p_to: to,
    }),
  ])

  if (entriesResult.error) {
    console.error('No se pudieron consultar los movimientos.', entriesResult.error)
    throw new Error('No pudimos cargar los movimientos del período.')
  }

  if (summaryResult.error) {
    console.error('No se pudo consultar el resumen del período.', summaryResult.error)
    throw new Error('No pudimos calcular el resumen del período.')
  }

  if (dailyTotalsResult.error) {
    console.error('No se pudieron consultar los totales diarios.', dailyTotalsResult.error)
    throw new Error('No pudimos calcular el detalle diario del período.')
  }

  return {
    entries: entriesResult.data,
    dailyTotals: dailyTotalsResult.data.map((total) => ({
      businessDate: total.business_date,
      salesCents: total.sales_cents,
      expensesCents: total.expenses_cents,
    })),
    summary: calculateCashSummaryFromRows(summaryResult.data),
    totalEntries: entriesResult.count ?? entriesResult.data.length,
  }
}

interface LoadDailyCloseInput {
  shopId: string
  businessDate: string
}

export async function loadDailyClose({
  shopId,
  businessDate,
}: LoadDailyCloseInput): Promise<DailyClose | null> {
  const { data, error } = await supabase
    .from('daily_closes')
    .select('*')
    .eq('shop_id', shopId)
    .eq('business_date', businessDate)
    .maybeSingle()

  if (error) {
    console.error('No se pudo consultar el cierre diario.', error)
    throw new Error('No pudimos consultar el estado del cierre.')
  }

  return data
}

interface CloseDayInput {
  shopId: string
  businessDate: string
  openingCashCents: number
  countedCashCents: number
}

export async function closeDay({
  shopId,
  businessDate,
  openingCashCents,
  countedCashCents,
}: CloseDayInput): Promise<DailyClose> {
  const { data, error } = await supabase.rpc('close_day', {
    p_shop: shopId,
    p_business_date: businessDate,
    p_opening_cash_cents: openingCashCents,
    p_counted_cash_cents: countedCashCents,
  })

  if (error) {
    console.error('No se pudo cerrar la caja.', error)

    if (error.message.includes('ya está cerrada'))
      throw new Error('La caja de ese día ya está cerrada.')

    if (error.message.includes('Solo el dueño'))
      throw new Error('Solo el dueño puede cerrar la caja.')

    throw new Error('No pudimos cerrar la caja. Revisá internet e intentá de nuevo.')
  }

  if (!data) throw new Error('La base no devolvió el cierre guardado.')

  return data
}

const ENTRY_SELECT =
  'id, business_date, kind, amount_cents, payment_method, category, sales_channel, note, occurred_at, voided_at, void_reason'
