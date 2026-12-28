export function resolveMigrateConnection(env) {
  if (env.DATABASE_URL) {
    return { connectionString: env.DATABASE_URL }
  }

  if (env.PGHOST && env.PGUSER && env.PGPASSWORD && env.PGDATABASE) {
    const config = {
      host: env.PGHOST,
      user: env.PGUSER,
      password: env.PGPASSWORD,
      database: env.PGDATABASE,
    }
    if (env.PGPORT) {
      const port = Number(env.PGPORT)
      if (!Number.isInteger(port)) {
        throw new Error(
          `db-migrate: PGPORT must be an integer, got ${JSON.stringify(env.PGPORT)}`,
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

export function formatMigrateTarget(client) {
  const port = client.port ?? 5432
  return `${client.host}:${port}/${client.database}`
}
