// Loopback-only D1 adapter. Run against a dedicated database outside the public site.
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import worker from './worker.mjs'

const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')

export function createKeeper({ origin, path = ':memory:' }) {
  if (
    !/^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin) ||
    new URL(origin).origin !== origin
  )
    throw Error('Expected an exact loopback origin')
  const sqlite = new DatabaseSync(path, { allowExtension: false })
  sqlite.exec(schema)
  const db = {
    prepare(query) {
      return {
        bind(...args) {
          const bound = []
          let position = 0
          // Node treats ?1 like a named parameter. Reorder the arguments so
          // the D1 and local paths evaluate the same numbered placeholders.
          const sql = query.replace(/\?(\d*)/g, (_, index) => {
            bound.push(args[index ? Number(index) - 1 : position++])
            return '?'
          })
          return () => ({ results: sqlite.prepare(sql).all(...bound) })
        },
      }
    },
    batch(statements) {
      sqlite.exec('BEGIN IMMEDIATE')
      try {
        const result = statements.map((statement) => statement())
        sqlite.exec('COMMIT')
        return result
      } catch (error) {
        sqlite.exec('ROLLBACK')
        throw error
      }
    },
  }
  return {
    fetch: (request) =>
      worker.fetch(request, { KEEPER_DB: db, KEEPER_ORIGIN: origin, KEEPER_LOCAL: '1' }),
    close: () => sqlite.close(),
  }
}
