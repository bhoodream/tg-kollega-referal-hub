// @vitest-environment node
import { access } from 'node:fs/promises'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const pagesRoot = path.resolve(import.meta.dirname, '../..')

const removedRouteFiles = [
  'pages/api/profile/cv.ts',
  'pages/api/profile/cv/download.ts',
  'pages/api/profile/cv/share.ts',
  'pages/api/members/cv/download.ts',
  'pages/cv/share/[token].ts',
] as const

const fileExists = async (relativePath: string): Promise<boolean> => {
  try {
    await access(path.join(pagesRoot, relativePath))
    return true
  } catch {
    return false
  }
}

describe('CV file upload, share and download routes', () => {
  it.each(removedRouteFiles)('does not register %s', async (relativePath) => {
    await expect(fileExists(relativePath)).resolves.toBe(false)
  })
})
