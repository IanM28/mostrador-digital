import type {
  EntryKind,
  EntrySource,
  ExpenseCategory,
  PaymentMethod,
  SalesChannel,
} from '../domain/cash-day-summary'
import type { PreparedEntryUpdate } from '../domain/entry-mutations'
import { supabase } from './supabase'

export interface EntryCreateInput {
  kind: EntryKind
  amountCents: number
  paymentMethod: PaymentMethod
  category: ExpenseCategory | null
  salesChannel: SalesChannel | null
  note: string | null
  source?: EntrySource
  sourceReason?: string | null
  occurredAt?: string
}

export async function createEntry({
  shopId,
  input,
}: {
  shopId: string
  input: EntryCreateInput
}): Promise<void> {
  const { error } = await supabase.from('entries').insert({
    shop_id: shopId,
    kind: input.kind,
    amount_cents: input.amountCents,
    payment_method: input.paymentMethod,
    category: input.category,
    sales_channel: input.salesChannel,
    note: input.note,
    ...(input.source ? { source: input.source } : {}),
    ...(input.sourceReason !== undefined
      ? { source_reason: input.sourceReason }
      : {}),
    ...(input.occurredAt ? { occurred_at: input.occurredAt } : {}),
  })

  if (error) throw error
}

export async function updateEntry({
  entryId,
  shopId,
  input,
}: {
  entryId: string
  shopId: string
  input: PreparedEntryUpdate
}): Promise<void> {
  const { error } = await supabase
    .from('entries')
    .update({
      amount_cents: input.amountCents,
      payment_method: input.paymentMethod,
      category: input.category,
      note: input.note,
      occurred_at: input.occurredAt,
    })
    .eq('id', entryId)
    .eq('shop_id', shopId)
    .is('voided_at', null)
    .select('id')
    .single()

  if (error) throw error
}

export async function voidEntry({
  entryId,
  shopId,
  userId,
  reason,
}: {
  entryId: string
  shopId: string
  userId: string
  reason: string | null
}): Promise<void> {
  const { error } = await supabase
    .from('entries')
    .update({
      voided_at: new Date().toISOString(),
      voided_by: userId,
      void_reason: reason,
    })
    .eq('id', entryId)
    .eq('shop_id', shopId)
    .is('voided_at', null)
    .select('id')
    .single()

  if (error) throw error
}
