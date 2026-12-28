import { Pool } from 'pg'
import type { PoolConfig, PoolClient, QueryResultRow } from 'pg'
import { getOptionalEnv } from '@revolyutsiya/toolkit'

export type DbRow = QueryResultRow

/** Семантика scripts/resolveMigrateConnection.mjs: DATABASE_URL, иначе
 *  PGHOST+PGUSER+PGPASSWORD+PGDATABASE (+ PGPORT — целое, иначе throw). */
export const resolveDbConnection = (): PoolConfig => {
  const databaseUrl = getOptionalEnv('DATABASE_URL')

  if (databaseUrl) {
    return { connectionString: databaseUrl }
  }

  const host = getOptionalEnv('PGHOST')
  const user = getOptionalEnv('PGUSER')
  const password = getOptionalEnv('PGPASSWORD')
  const database = getOptionalEnv('PGDATABASE')

  if (host && user && password && database) {
    const config: PoolConfig = {
      host,
      user,
      password,
      database,
    }
    const portRaw = getOptionalEnv('PGPORT')
    if (portRaw) {
      const port = Number(portRaw)
      if (!Number.isInteger(port)) {
        throw new Error(
          `db-migrate: PGPORT must be an integer, got ${JSON.stringify(portRaw)}`,
        )
      }
      config.port = port
    }
    return config
  }

  throw new Error(
    'DATABASE_URL is not set and PGHOST, PGUSER, PGPASSWORD, PGDATABASE are not all set',
  )
}

let pool: Pool | null = null

export const getDbPool = (): Pool => {
  if (!pool) {
    pool = new Pool(resolveDbConnection())
    pool.on('error', (error) => {
      // pg-pool прикрепляет к ошибке упавший client (user/host/database) —
      // сам объект ошибки в лог не попадает, только код
      const code =
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        typeof (error as { code?: unknown }).code === 'string'
          ? (error as { code: string }).code
          : 'unknown'
      console.error('db: unexpected pool error', code)
    })
  }
  return pool
}

export const query = async <R extends DbRow = DbRow>(
  text: string,
  params?: unknown[],
): Promise<R[]> => {
  const result = await getDbPool().query(text, params)
  return result.rows
}

export type Transaction = {
  query: <R extends DbRow = DbRow>(text: string, params?: unknown[]) => Promise<R[]>
}

/** BEGIN … COMMIT; ошибка в work → ROLLBACK и rethrow. tx.query — один PoolClient. */
export const transaction = async <T>(
  work: (tx: Transaction) => Promise<T>,
): Promise<T> => {
  const client: PoolClient = await getDbPool().connect()
  let destroyClient = false
  try {
    await client.query('BEGIN')
    const tx: Transaction = {
      query: async <R extends DbRow = DbRow>(text: string, params?: unknown[]) => {
        const result = await client.query(text, params)
        return result.rows
      },
    }
    const result = await work(tx)
    await client.query('COMMIT')
    return result
  } catch (error) {
    try {
      await client.query('ROLLBACK')
    } catch {
      // откат не удался (например, соединение умерло) — клиента уничтожаем,
      // наружу идёт исходная ошибка
      destroyClient = true
    }
    throw error
  } finally {
    if (destroyClient) {
      client.release(true)
    } else {
      client.release()
    }
  }
}

const isPgErrorWithCode = (error: unknown, code: string): boolean => {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return false
  }
  return (error as { code?: unknown }).code === code
}

export const isUniqueViolation = (error: unknown): boolean =>
  isPgErrorWithCode(error, '23505')

export const isForeignKeyViolation = (error: unknown): boolean =>
  isPgErrorWithCode(error, '23503')

export const closeDbPool = async (): Promise<void> => {
  if (!pool) {
    return
  }
  const closing = pool
  pool = null
  await closing.end()
}
