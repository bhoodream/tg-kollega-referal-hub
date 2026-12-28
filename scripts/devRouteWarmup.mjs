import { readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const routeExtension = '.ts'
const testSuffix = '.test.ts'
const dynamicSegment = /^\[[^/]+\]$/
const warmupParam = 'warmup'
const requestTimeoutMs = 30_000

const defaultLogger = {
  info: (...args) => {
    console.info(...args)
  },
  error: (...args) => {
    console.error(...args)
  },
}

export async function listDevWarmupTargets(apiDir) {
  const files = await collectRouteFiles(apiDir)
  const targets = files.map((file) => toTarget(apiDir, file))
  return targets.sort((left, right) => (left.path < right.path ? -1 : left.path > right.path ? 1 : 0))
}

export async function warmDevRoutes({ origin, apiDir, fetchImpl = fetch, logger = defaultLogger }) {
  const targets = await listDevWarmupTargets(apiDir)
  let failed = 0
  for (const target of targets) {
    try {
      const response = await fetchImpl(`${origin}${target.path}`, requestInit())
      logger.info(`[dev-warmup] ${target.method} ${target.path} ${response.status}`)
    } catch (error) {
      failed += 1
      logger.error(`[dev-warmup] ${target.method} ${target.path} failed`, error)
    }
  }
  logger.info(`[dev-warmup] done ${targets.length} routes, ${failed} failed`)
  return { total: targets.length, failed }
}

export function devRouteWarmupPlugin(options = {}) {
  const logger = options.logger ?? defaultLogger
  const plugin = {
    name: 'dev-route-warmup',
    apply: 'serve',
    warming: Promise.resolve(),
    configureServer(server) {
      const httpServer = server.httpServer
      if (!httpServer) return
      const start = () => {
        const address = httpServer.address?.()
        const port = address && typeof address === 'object' ? address.port : undefined
        if (!port) {
          logger.error('[dev-warmup] skipped: server has no port')
          return
        }
        plugin.warming = warmDevRoutes({
          origin: `http://127.0.0.1:${port}`,
          apiDir: options.apiDir ?? defaultApiDir(),
          fetchImpl: options.fetchImpl,
          logger,
        }).catch((error) => {
          logger.error('[dev-warmup] failed', error)
          return { total: 0, failed: 1 }
        })
      }
      if (httpServer.listening) start()
      else httpServer.once('listening', start)
    },
  }
  return plugin
}

function requestInit() {
  return { method: 'GET', signal: AbortSignal.timeout(requestTimeoutMs) }
}

function toTarget(apiDir, file) {
  const relative = path.relative(apiDir, file).replaceAll('\\', '/')
  const withoutExt = relative.slice(0, -routeExtension.length)
  const segments = withoutExt.split('/').flatMap((segment) => {
    if (segment === 'index') return []
    if (dynamicSegment.test(segment)) return [warmupParam]
    return [segment]
  })
  return {
    path: `/api/${segments.join('/')}`,
    method: 'GET',
  }
}

async function collectRouteFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await collectRouteFiles(fullPath)))
      continue
    }
    if (!entry.isFile() || !entry.name.endsWith(routeExtension) || entry.name.endsWith(testSuffix)) {
      continue
    }
    files.push(fullPath)
  }
  return files
}

function defaultApiDir() {
  return fileURLToPath(new URL('../src/pages/api', import.meta.url))
}
