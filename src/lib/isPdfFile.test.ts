import { describe, expect, it } from 'vitest'
import { isPdfFile } from './isPdfFile'

describe('isPdfFile', () => {
  it('accepts application/pdf', () => {
    expect(isPdfFile({ type: 'application/pdf', name: 'resume.pdf' })).toBe(true)
  })

  it('accepts empty mime with .pdf extension', () => {
    expect(isPdfFile({ type: '', name: 'resume.pdf' })).toBe(true)
  })

  it('accepts octet-stream with .pdf extension', () => {
    expect(isPdfFile({ type: 'application/octet-stream', name: 'resume.pdf' })).toBe(true)
  })

  it('rejects non-pdf mime without extension', () => {
    expect(isPdfFile({ type: 'image/png', name: 'resume.png' })).toBe(false)
  })
})
