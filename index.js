/** Host half: durable per-day memos and the authenticated Remote operations. */

import { randomUUID } from 'node:crypto'
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import {
  MemoInputError,
  addItem,
  blankDay,
  copyDay,
  dayRecordSchema,
  editItem,
  isValidDateKey,
  removeItem,
  setItemDone,
  setNote,
  storageKey,
} from './core.js'

const DOMAIN_NAME = 'daily_work_memo'
const TABLE_NAME = 'days'
const SERVICE_NAME = 'dailyWorkMemo'

const domainSpec = {
  name: DOMAIN_NAME,
  version: 1,
  layout: 'per-record',
  tables: {
    [TABLE_NAME]: { valueSchema: dayRecordSchema },
  },
}

function ok(day) {
  return { ok: true, day: copyDay(day) }
}

function fail(code, message) {
  return { ok: false, code, message }
}

function unavailable(message = 'The work memo storage is unavailable.') {
  return fail('unavailable', message)
}

function isRequest(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** One instance owns the storage domain, its write chain, and its teardown. */
export class DailyWorkMemoService extends TypertRemoteService {
  static inject = ['storageDomain']

  constructor(ctx) {
    super(ctx, SERVICE_NAME)
    this.domain = undefined
    this.opening = undefined
    this.stopping = false
    this.chain = Promise.resolve()
    this.disposal = undefined
    ctx.effect(() => () => this.dispose())
  }

  async openDomain() {
    if (this.domain !== undefined) return this.domain
    if (this.opening === undefined) {
      this.opening = this.ctx.storageDomain.open(domainSpec).then(
        (domain) => {
          this.domain = domain
          return domain
        },
        (error) => {
          this.opening = undefined
          throw error
        },
      )
    }
    return this.opening
  }

  /**
   * Run one accepted operation after every earlier operation. Reads share the
   * chain so an operation never observes a half-applied mutation.
   */
  serialize(work) {
    if (this.stopping) return Promise.resolve(unavailable())
    const run = this.chain.then(work)
    this.chain = run.then(() => undefined, () => undefined)
    return run
  }

  dispose() {
    if (this.disposal !== undefined) return this.disposal
    this.stopping = true
    this.disposal = (async () => {
      await this.chain
      if (this.domain !== undefined) {
        const domain = this.domain
        this.domain = undefined
        await domain.close()
      }
    })()
    return this.disposal
  }

  async getDay(request) {
    if (!isRequest(request)) return fail('invalid_request', 'Expected a date request.')
    if (!isValidDateKey(request.date)) return fail('invalid_date', 'Expected a valid YYYY-MM-DD date.')
    try {
      return await this.serialize(async () => {
        try {
          const table = (await this.openDomain()).table(TABLE_NAME)
          const stored = table.get(storageKey(request.date))
          if (stored === undefined) return ok(blankDay(request.date))
          if (stored.date !== request.date)
            throw new Error('daily-work-memo: the stored date does not match its key')
          return ok(stored)
        } catch (error) {
          this.report(error, 'read')
          return unavailable()
        }
      })
    } catch (error) {
      this.report(error, 'read')
      return unavailable()
    }
  }

  async mutate(request, change) {
    if (!isRequest(request)) return fail('invalid_request', 'Expected a memo request.')
    if (!isValidDateKey(request.date)) return fail('invalid_date', 'Expected a valid YYYY-MM-DD date.')
    if (!Number.isSafeInteger(request.expectedRevision) || request.expectedRevision < 0)
      return fail('invalid_request', 'Expected the revision that the request was based on.')
    try {
      return await this.serialize(async () => {
        let table
        let current
        try {
          table = (await this.openDomain()).table(TABLE_NAME)
          const key = storageKey(request.date)
          const stored = table.get(key)
          current = stored ?? blankDay(request.date)
          if (stored !== undefined && stored.date !== request.date)
            throw new Error('daily-work-memo: the stored date does not match its key')
          if (current.revision !== request.expectedRevision)
            return fail('conflict', 'This day was changed in another window.')
          let next
          try {
            next = change(current, new Date().toISOString())
          } catch (error) {
            if (error instanceof MemoInputError) return fail(error.code, error.message)
            throw error
          }
          if (next === null) return fail('not_found', 'That task no longer exists.')
          if (next !== current) {
            await table.put(key, next)
            current = next
          }
        } catch (error) {
          this.report(error, 'write')
          return unavailable()
        }
        return ok(current)
      })
    } catch (error) {
      this.report(error, 'write')
      return unavailable()
    }
  }

  async addItem(request) {
    if (!isRequest(request)) return fail('invalid_request', 'Expected a memo request.')
    return this.mutate(request, (day, now) => {
      let id
      do id = randomUUID()
      while (day.items.some(item => item.id === id))
      return addItem(day, request.text, id, now)
    })
  }

  async editItem(request) {
    if (!isRequest(request)) return fail('invalid_request', 'Expected a memo request.')
    if (typeof request.id !== 'string' || request.id.length === 0)
      return fail('invalid_request', 'Expected the task identity.')
    return this.mutate(request, (day, now) => editItem(day, request.id, request.text, now))
  }

  async setItemDone(request) {
    if (!isRequest(request)) return fail('invalid_request', 'Expected a memo request.')
    if (typeof request.id !== 'string' || request.id.length === 0)
      return fail('invalid_request', 'Expected the task identity.')
    return this.mutate(request, (day, now) => setItemDone(day, request.id, request.done, now))
  }

  async removeItem(request) {
    if (!isRequest(request)) return fail('invalid_request', 'Expected a memo request.')
    if (typeof request.id !== 'string' || request.id.length === 0)
      return fail('invalid_request', 'Expected the task identity.')
    return this.mutate(request, (day, now) => removeItem(day, request.id, now))
  }

  async setNote(request) {
    if (!isRequest(request)) return fail('invalid_request', 'Expected a memo request.')
    return this.mutate(request, (day, now) => setNote(day, request.note, now))
  }

  report(error, operation) {
    try {
      this.ctx.logger?.warn?.(`daily-work-memo ${operation} failed: ${String(error)}`)
    } catch {
      // Logging must never turn a handled storage failure into an unhandled one.
    }
  }
}

/**
 * Decorate without a TypeScript build. This invokes the installed decorator
 * with the same context fields it uses, then runs the initializer it registered
 * to write the method marker on the prototype.
 */
function markRemote(method) {
  let initialize
  const context = {
    kind: 'method',
    name: method,
    static: false,
    private: false,
    access: {
      has: object => method in object,
      get: object => object[method],
      set: (object, value) => { object[method] = value },
    },
    addInitializer(initializer) { initialize = initializer },
  }
  Remote(method)(DailyWorkMemoService.prototype[method], context)
  initialize.call(Object.create(DailyWorkMemoService.prototype))
}

for (const method of ['getDay', 'addItem', 'editItem', 'setItemDone', 'removeItem', 'setNote'])
  markRemote(method)

export default DailyWorkMemoService
