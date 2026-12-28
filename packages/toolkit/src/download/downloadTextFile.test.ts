import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadBlob, downloadTextFile } from './downloadTextFile'

function stubAnchor() {
  const click = vi.fn()
  const nativeCreate = document.createElement.bind(document)
  vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => {
    if (tag === 'a') {
      return { click, href: '', download: '' } as unknown as HTMLAnchorElement
    }
    return nativeCreate(tag)
  }) as typeof document.createElement)
  return click
}

describe('downloadTextFile', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('clicks a temporary anchor for the blob', () => {
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    const click = stubAnchor()

    downloadTextFile('notes.txt', 'hello', 'text/plain')

    expect(createObjectURL).toHaveBeenCalledOnce()
    expect(createObjectURL.mock.calls[0]?.[0]).toBeInstanceOf(Blob)
    expect(click).toHaveBeenCalledOnce()
  })

  it('keeps the object URL alive until the browser has started the download', () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test')
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    stubAnchor()

    downloadTextFile('notes.txt', 'hello', 'text/plain')
    expect(revokeObjectURL).not.toHaveBeenCalled()

    vi.runAllTimers()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test')
  })

  it('downloads an existing blob', () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:pdf')
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    const click = stubAnchor()

    downloadBlob('report.pdf', new Blob(['%PDF']))
    vi.runAllTimers()

    expect(click).toHaveBeenCalledOnce()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:pdf')
  })
})
