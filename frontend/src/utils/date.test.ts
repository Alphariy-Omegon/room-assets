import { describe, expect, it } from 'vitest'
import { toUtcIso } from './date'

describe('toUtcIso', () => {
  it('converts a winter local datetime to UTC using the runtime timezone', () => {
    const localInput = '2025-01-15T09:30'

    expect(toUtcIso(localInput)).toBe(new Date(localInput).toISOString())
  })

  it('converts a summer local datetime to UTC using the runtime timezone', () => {
    const localInput = '2025-07-15T09:30'

    expect(toUtcIso(localInput)).toBe(new Date(localInput).toISOString())
  })
})