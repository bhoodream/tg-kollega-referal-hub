import { describe, expect, it } from 'vitest'
import { buildInlineContentDisposition } from './contentDisposition'

describe('buildInlineContentDisposition', () => {
  it('uses a simple filename for ASCII names', () => {
    expect(buildInlineContentDisposition('resume.pdf')).toBe('inline; filename="resume.pdf"')
  })

  it('encodes non-ASCII filenames with RFC 5987 filename*', () => {
    const header = buildInlineContentDisposition('Договор аренды жилого помещения (январь 2025).pdf')

    expect(header).toContain('inline; filename="')
    expect(header).toContain('filename*=UTF-8\'\'')
    expect(header).toContain(
      encodeURIComponent('Договор аренды жилого помещения (январь 2025).pdf'),
    )
    expect(() => new Response(null, { headers: { 'Content-Disposition': header } })).not.toThrow()
  })

  it('strips double quotes from the filename', () => {
    expect(buildInlineContentDisposition('bad"name.pdf')).toBe('inline; filename="badname.pdf"')
  })
})
