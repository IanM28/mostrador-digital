import { shopConfig } from '../config/shopConfig'
import type {
  EntryKind,
  EntrySource,
  ExpenseCategory,
  PaymentMethod,
  SalesChannel,
} from './cash-day-summary'
import { parsePesosToCents } from '../lib/money'

export interface EntryUpdateDraft {
  kind: EntryKind
  amount: string
  paymentMethod: PaymentMethod
  category: ExpenseCategory | null
  note: string
  businessDate: string
}

export interface PreparedEntryUpdate {
  amountCents: number
  paymentMethod: PaymentMethod
  category: ExpenseCategory | null
  note: string | null
  businessDate: string
  occurredAt: string
}

export interface CloseAdjustmentEntryInput {
  kind: EntryKind
  amountCents: number
  paymentMethod: PaymentMethod
  category: ExpenseCategory | null
  salesChannel: SalesChannel | null
  note: string | null
}

export interface PreparedCloseAdjustment extends CloseAdjustmentEntryInput {
  source: Extract<EntrySource, 'close_adjustment'>
  sourceReason: string
  occurredAt: string
}

export interface PreparationResult<Value> {
  value: Value | null
  error: string | null
}

export function prepareEntryUpdate({
  draft,
}: {
  draft: EntryUpdateDraft
}): PreparationResult<PreparedEntryUpdate> {
  const amountCents = parsePesosToCents(draft.amount)

  if (!amountCents || amountCents <= 0)
    return failure('Ingresá un monto mayor a cero.')

  if (draft.kind === 'egreso' && !draft.category)
    return failure('Elegí una categoría para el egreso.')

  if (!isBusinessDate(draft.businessDate))
    return failure('Elegí una fecha válida.')

  const note = draft.note.trim()

  if (note.length > shopConfig.noteMaxLength)
    return failure(
      `La nota no puede superar los ${shopConfig.noteMaxLength} caracteres.`,
    )

  return {
    value: {
      amountCents,
      paymentMethod: draft.paymentMethod,
      category: draft.kind === 'egreso' ? draft.category : null,
      note: note || null,
      businessDate: draft.businessDate,
      occurredAt: businessDateAtConfiguredHour({
        businessDate: draft.businessDate,
      }),
    },
    error: null,
  }
}

export function prepareVoidReason({
  reason,
}: {
  reason: string
}): PreparationResult<string | null> {
  const trimmedReason = reason.trim()

  if (trimmedReason.length > shopConfig.noteMaxLength)
    return failure(
      `El motivo no puede superar los ${shopConfig.noteMaxLength} caracteres.`,
    )

  return {
    value: trimmedReason || null,
    error: null,
  }
}

export function prepareCloseAdjustment({
  input,
  businessDate,
  justification,
  isClosed,
  hasPermission,
}: {
  input: CloseAdjustmentEntryInput
  businessDate: string
  justification: string
  isClosed: boolean
  hasPermission: boolean
}): PreparationResult<PreparedCloseAdjustment> {
  if (!hasPermission)
    return failure('No tenés permiso para cargar movimientos desde Cierres.')

  if (isClosed)
    return failure('La caja está cerrada. No se pueden agregar movimientos.')

  if (!Number.isSafeInteger(input.amountCents) || input.amountCents <= 0)
    return failure('Ingresá un monto mayor a cero.')

  if (input.kind === 'egreso' && !input.category)
    return failure('Elegí una categoría para el egreso.')

  if (input.kind === 'venta' && !input.salesChannel)
    return failure('Elegí un canal para la venta.')

  if (!isBusinessDate(businessDate))
    return failure('La fecha revisada no es válida.')

  const trimmedJustification = justification.trim()

  if (!trimmedJustification)
    return failure('Escribí una justificación para guardar el movimiento.')

  if (trimmedJustification.length > shopConfig.noteMaxLength)
    return failure(
      `La justificación no puede superar los ${shopConfig.noteMaxLength} caracteres.`,
    )

  const trimmedNote = input.note?.trim() || null

  if (trimmedNote && trimmedNote.length > shopConfig.noteMaxLength)
    return failure(
      `La nota no puede superar los ${shopConfig.noteMaxLength} caracteres.`,
    )

  return {
    value: {
      ...input,
      category: input.kind === 'egreso' ? input.category : null,
      salesChannel: input.kind === 'venta' ? input.salesChannel : null,
      note: trimmedNote,
      source: 'close_adjustment',
      sourceReason: trimmedJustification,
      occurredAt: businessDateAtConfiguredHour({ businessDate }),
    },
    error: null,
  }
}

export function businessDateAtConfiguredHour({
  businessDate,
}: {
  businessDate: string
}): string {
  if (!isBusinessDate(businessDate))
    throw new TypeError('La fecha de caja no es válida.')

  const [year, month, day] = businessDate.split('-').map(Number)
  const utcGuess = Date.UTC(
    year,
    month - 1,
    day,
    shopConfig.entryEditHour,
  )
  const offset = getTimeZoneOffsetMilliseconds({
    instant: new Date(utcGuess),
    timeZone: shopConfig.displayTimeZone,
  })

  return new Date(utcGuess - offset).toISOString()
}

function getTimeZoneOffsetMilliseconds({
  instant,
  timeZone,
}: {
  instant: Date
  timeZone: string
}): number {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant)
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, Number(part.value)]),
  )

  return (
    Date.UTC(
      values.year,
      values.month - 1,
      values.day,
      values.hour,
      values.minute,
      values.second,
    ) - instant.getTime()
  )
}

function isBusinessDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false

  const [, year, month, day] = match
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))

  return date.toISOString().slice(0, 10) === value
}

function failure<Value>(error: string): PreparationResult<Value> {
  return { value: null, error }
}
