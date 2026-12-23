/** Pure day-record rules shared by the Host service and its tests. */

export const MAX_TASK_LENGTH = 500
export const MAX_NOTE_LENGTH = 20_000

const DATE_KEY = /^(\d{4})-(\d{2})-(\d{2})$/

/** A rejected field value with a stable code for the UI. */
export class MemoInputError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'MemoInputError'
    this.code = code
  }
}

export function characterCount(value) {
  return Array.from(value).length
}

/** Validate a literal calendar date without applying any timezone conversion. */
export function isValidDateKey(value) {
  if (typeof value !== 'string') return false
  const match = DATE_KEY.exec(value)
  if (match === null) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return false
  const date = new Date(0)
  date.setUTCHours(0, 0, 0, 0)
  date.setUTCFullYear(year, month - 1, day)
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day
}

export function storageKey(date) {
  if (!isValidDateKey(date))
    throw new MemoInputError('invalid_date', 'The date must be a real YYYY-MM-DD calendar date.')
  return date.replaceAll('-', '')
}

export function blankDay(date) {
  if (!isValidDateKey(date))
    throw new MemoInputError('invalid_date', 'The date must be a real YYYY-MM-DD calendar date.')
  return { date, revision: 0, items: [], note: '', updatedAt: null }
}

export function normalizeTaskText(value) {
  if (typeof value !== 'string')
    throw new MemoInputError('invalid_text', 'Task text must be a string.')
  const text = value.trim()
  if (text.length === 0)
    throw new MemoInputError('invalid_text', 'Task text cannot be empty.')
  if (characterCount(text) > MAX_TASK_LENGTH)
    throw new MemoInputError('invalid_text', `Task text cannot exceed ${MAX_TASK_LENGTH} characters.`)
  return text
}

export function normalizeNote(value) {
  if (typeof value !== 'string')
    throw new MemoInputError('invalid_note', 'The note must be a string.')
  if (characterCount(value) > MAX_NOTE_LENGTH)
    throw new MemoInputError('invalid_note', `The note cannot exceed ${MAX_NOTE_LENGTH} characters.`)
  return value
}

function copyItem(item) {
  return { ...item }
}

/** Return a detached copy so callers can never mutate a stored record. */
export function copyDay(day) {
  return {
    date: day.date,
    revision: day.revision,
    items: day.items.map(copyItem),
    note: day.note,
    updatedAt: day.updatedAt,
  }
}

function withChange(day, change, now) {
  return { ...copyDay(day), ...change, revision: day.revision + 1, updatedAt: now }
}

export function addItem(day, rawText, id, now) {
  const text = normalizeTaskText(rawText)
  if (day.items.some(item => item.id === id))
    throw new MemoInputError('duplicate_id', 'The generated task identity was already in use.')
  return withChange(day, {
    items: [...day.items.map(copyItem), { id, text, done: false, createdAt: now }],
  }, now)
}

export function editItem(day, id, rawText, now) {
  const text = normalizeTaskText(rawText)
  const found = day.items.find(item => item.id === id)
  if (found === undefined) return null
  if (found.text === text) return day
  return withChange(day, {
    items: day.items.map(item => item.id === id ? { ...item, text } : copyItem(item)),
  }, now)
}

export function setItemDone(day, id, done, now) {
  if (typeof done !== 'boolean')
    throw new MemoInputError('invalid_done', 'The completed state must be true or false.')
  const found = day.items.find(item => item.id === id)
  if (found === undefined) return null
  if (found.done === done) return day
  return withChange(day, {
    items: day.items.map(item => item.id === id ? { ...item, done } : copyItem(item)),
  }, now)
}

export function removeItem(day, id, now) {
  if (!day.items.some(item => item.id === id)) return null
  return withChange(day, {
    items: day.items.filter(item => item.id !== id).map(copyItem),
  }, now)
}

export function setNote(day, rawNote, now) {
  const note = normalizeNote(rawNote)
  if (note === day.note) return day
  return withChange(day, { note }, now)
}

function invalidRecord(detail) {
  throw new Error(`daily-work-memo: invalid stored day record: ${detail}`)
}

function validTimestamp(value) {
  return typeof value === 'string'
    && value.length <= 64
    && !Number.isNaN(Date.parse(value))
}

function parseId(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 100)
    invalidRecord('task identity')
  return value
}

/**
 * Validate a stored record and project it onto the current schema. `parse` is
 * the method the storage domain calls when opening its table.
 */
export const dayRecordSchema = {
  parse(raw) {
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw))
      invalidRecord('record is not an object')
    if (!isValidDateKey(raw.date)) invalidRecord('date')
    if (!Number.isSafeInteger(raw.revision) || raw.revision < 1) invalidRecord('revision')
    if (typeof raw.note !== 'string' || characterCount(raw.note) > MAX_NOTE_LENGTH)
      invalidRecord('note')
    if (!validTimestamp(raw.updatedAt)) invalidRecord('updatedAt')
    if (!Array.isArray(raw.items)) invalidRecord('items')
    const ids = new Set()
    const items = raw.items.map((item) => {
      if (item === null || typeof item !== 'object' || Array.isArray(item))
        invalidRecord('task is not an object')
      const id = parseId(item.id)
      if (ids.has(id)) invalidRecord('duplicate task identity')
      ids.add(id)
      if (typeof item.text !== 'string' || characterCount(item.text) > MAX_TASK_LENGTH
        || item.text.trim().length === 0)
        invalidRecord('task text')
      if (typeof item.done !== 'boolean') invalidRecord('task completed state')
      if (!validTimestamp(item.createdAt)) invalidRecord('task createdAt')
      return { id, text: item.text, done: item.done, createdAt: item.createdAt }
    })
    return {
      date: raw.date,
      revision: raw.revision,
      items,
      note: raw.note,
      updatedAt: raw.updatedAt,
    }
  },
}
