import { vi } from 'vitest'

export const navigate = vi.fn((_path: string) => Promise.resolve())
