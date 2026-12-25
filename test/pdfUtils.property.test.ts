import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import * as fc from 'fast-check'
import { revokeFileUrls } from '../src/lib/fileUrls'

const original = URL.revokeObjectURL
let revoked: string[] = []

beforeEach(() => {
  revoked = []
  URL.revokeObjectURL = (url: string) => {
    revoked.push(url)
  }
})

afterEach(() => {
  URL.revokeObjectURL = original
})

const urlArb = fc.stringMatching(/^blob:http:\/\/localhost\/[a-z0-9-]{1,20}$/)

describe('revokeFileUrls', () => {
  test('revokes the preview and every page exactly once', () => {
    fc.assert(
      fc.property(urlArb, fc.array(urlArb, { maxLength: 8 }), (previewUrl, pages) => {
        revoked = []
        revokeFileUrls({ previewUrl, pages })
        expect(revoked).toEqual([previewUrl, ...pages])
      }),
      { numRuns: 300 },
    )
  })

  test('a file with no pages still revokes its preview', () => {
    fc.assert(
      fc.property(urlArb, (previewUrl) => {
        revoked = []
        revokeFileUrls({ previewUrl })
        expect(revoked).toEqual([previewUrl])
      }),
      { numRuns: 200 },
    )
  })

  test('an empty page list revokes only the preview', () => {
    fc.assert(
      fc.property(urlArb, (previewUrl) => {
        revoked = []
        revokeFileUrls({ previewUrl, pages: [] })
        expect(revoked).toEqual([previewUrl])
      }),
      { numRuns: 200 },
    )
  })

  test('never throws, whatever the file carries', () => {
    fc.assert(
      fc.property(
        fc.record(
          {
            previewUrl: fc.oneof(urlArb, fc.string()),
            pages: fc.oneof(fc.constant(undefined), fc.array(fc.string(), { maxLength: 5 })),
          },
          { requiredKeys: ['previewUrl'] },
        ),
        (file) => {
          revoked = []
          expect(() => revokeFileUrls(file)).not.toThrow()
        },
      ),
      { numRuns: 300 },
    )
  })
})
