import assert from 'node:assert/strict'
import test from 'node:test'
import {
  MAX_NOTE_LENGTH,
  MAX_TASK_LENGTH,
  MemoInputError,
  addItem,
  blankDay,
  characterCount,
  copyDay,
  dayRecordSchema,
  editItem,
  isValidDateKey,
  normalizeTaskText,
  removeItem,
  setItemDone,
  setNote,
  storageKey,
} from '../core.js'

const T0 = '2026-12-23T01:02:03.000Z'
const T1 = '2026-12-23T01:02:04.000Z'
const T2 = '2026-12-23T01:02:05.000Z'

test('calendar dates are validated literally, including leap years', () => {
  assert.equal(isValidDateKey('2026-12-23'), true)
  assert.equal(isValidDateKey('2024-02-29'), true)
  assert.equal(isValidDateKey('2025-02-29'), false)
  assert.equal(isValidDateKey('2026-04-31'), false)
  assert.equal(isValidDateKey('0000-01-01'), false)
  assert.equal(isValidDateKey('2026-2-03'), false)
  assert.equal(isValidDateKey('2026-12-23T00:00:00Z'), false)
  assert.equal(isValidDateKey(''), false)
  assert.equal(storageKey('2026-12-23'), '20261223')
  assert.throws(() => storageKey('2026-02-30'), MemoInputError)
})

test('a missing day is an unpersisted empty record', () => {
  assert.deepEqual(blankDay('2026-12-23'), {
    date: '2026-12-23',
    revision: 0,
    items: [],
    note: '',
    updatedAt: null,
  })
})

test('adding a task trims text, records stable fields, and never mutates its input', () => {
  const before = blankDay('2026-12-23')
  const after = addItem(before, '  写周报  ', 'task-1', T0)
  assert.deepEqual(before, blankDay('2026-12-23'))
  assert.equal(after.revision, 1)
  assert.equal(after.updatedAt, T0)
  assert.deepEqual(after.items, [{ id: 'task-1', text: '写周报', done: false, createdAt: T0 }])
  assert.deepEqual(before.items, [])
})

test('task text rejects empty or oversized values and counts Unicode code points', () => {
  assert.equal(normalizeTaskText('  中文任务  '), '中文任务')
  const allowed = '😀'.repeat(MAX_TASK_LENGTH)
  assert.equal(characterCount(allowed), MAX_TASK_LENGTH)
  assert.equal(normalizeTaskText(allowed), allowed)
  assert.throws(() => normalizeTaskText(' \n\t '), MemoInputError)
  assert.throws(() => normalizeTaskText('😀'.repeat(MAX_TASK_LENGTH + 1)), MemoInputError)
  assert.throws(() => normalizeTaskText(123), MemoInputError)
})

test('editing a task is versioned, preserves order, and is a no-op for identical text', () => {
  let day = addItem(blankDay('2026-12-23'), 'first', 'a', T0)
  day = addItem(day, 'second', 'b', T0)
  const unchanged = editItem(day, 'a', ' first ', T2)
  assert.equal(unchanged, day)
  const edited = editItem(day, 'a', 'first, revised', T1)
  assert.equal(edited.revision, 3)
  assert.deepEqual(edited.items.map(item => item.id), ['a', 'b'])
  assert.deepEqual(edited.items.map(item => item.text), ['first, revised', 'second'])
  assert.equal(day.items[0].text, 'first')
  assert.equal(editItem(day, 'missing', 'x', T2), null)
})

test('checking a task is idempotent per value and preserves everything else', () => {
  let day = addItem(blankDay('2026-12-23'), 'do it', 'a', T0)
  day = setNote(day, 'keep this', T1)
  const before = copyDay(day)
  const done = setItemDone(day, 'a', true, T2)
  assert.equal(done.items[0].done, true)
  assert.equal(done.note, 'keep this')
  assert.equal(done.items[0].createdAt, T0)
  assert.equal(done.revision, before.revision + 1)
  assert.equal(setItemDone(done, 'a', true, T2), done)
  assert.equal(done.items[0].done, true)
  assert.equal(day.items[0].done, false)
  assert.equal(setItemDone(day, 'missing', true, T2), null)
  assert.throws(() => setItemDone(day, 'a', 'yes', T2), MemoInputError)
})

test('removing the final task retains a versioned, empty day record', () => {
  let day = addItem(blankDay('2026-12-23'), 'temporary', 'a', T0)
  day = removeItem(day, 'a', T1)
  assert.deepEqual(day.items, [])
  assert.equal(day.revision, 2)
  assert.equal(day.date, '2026-12-23')
  assert.equal(removeItem(day, 'a', T2), null)
})

test('notes preserve newlines, enforce the limit, and are idempotent', () => {
  const day = blankDay('2026-12-23')
  const written = setNote(day, '进展\n卡点：等待反馈', T0)
  assert.equal(written.note, '进展\n卡点：等待反馈')
  assert.equal(written.revision, 1)
  assert.equal(setNote(written, '进展\n卡点：等待反馈', T1), written)
  const largest = setNote(day, '字'.repeat(MAX_NOTE_LENGTH), T1)
  assert.equal(characterCount(largest.note), MAX_NOTE_LENGTH)
  assert.throws(() => setNote(day, '字'.repeat(MAX_NOTE_LENGTH + 1), T1), MemoInputError)
  assert.throws(() => setNote(day, null, T1), MemoInputError)
})

test('detached copies cannot change the source record', () => {
  const source = addItem(blankDay('2026-12-23'), 'original', 'a', T0)
  const copy = copyDay(source)
  copy.items[0].text = 'changed'
  copy.note = 'changed'
  assert.equal(source.items[0].text, 'original')
  assert.equal(source.note, '')
})

test('stored-record parsing accepts the saved schema and rejects damage', () => {
  let day = addItem(blankDay('2026-12-23'), 'task', 'a', T0)
  day = setNote(day, 'note', T1)
  assert.deepEqual(dayRecordSchema.parse({ ...day, futureField: true }), day)

  assert.throws(() => dayRecordSchema.parse({ ...day, revision: 0 }))
  assert.throws(() => dayRecordSchema.parse({ ...day, date: '2026-02-30' }))
  assert.throws(() => dayRecordSchema.parse({ ...day, note: 42 }))
  assert.throws(() => dayRecordSchema.parse({ ...day, updatedAt: 'not-a-date' }))
  assert.throws(() => dayRecordSchema.parse({ ...day, items: [{ ...day.items[0], done: 'yes' }] }))
  assert.throws(() => dayRecordSchema.parse({ ...day, items: [day.items[0], { ...day.items[0] }] }))
  assert.throws(() => dayRecordSchema.parse(null))
})
