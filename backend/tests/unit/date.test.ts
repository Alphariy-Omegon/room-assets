import { describe, expect, it } from 'vitest'
import { overlaps } from '../../src/utils/date.js'

const dateAt = (time: string): Date =>
  new Date(`2025-04-10T${time}:00.000Z`)

const cases = [
  {
    name: 'does not overlap when there is a gap',
    firstStart: '09:00',
    firstEnd: '10:00',
    secondStart: '11:00',
    secondEnd: '12:00',
    expected: false,
  },
  {
    name: 'allows adjacent intervals when the first ends at the second start',
    firstStart: '09:00',
    firstEnd: '10:00',
    secondStart: '10:00',
    secondEnd: '11:00',
    expected: false,
  },
  {
    name: 'allows adjacent intervals in reverse order',
    firstStart: '10:00',
    firstEnd: '11:00',
    secondStart: '09:00',
    secondEnd: '10:00',
    expected: false,
  },
  {
    name: 'detects a partial overlap',
    firstStart: '09:00',
    firstEnd: '11:00',
    secondStart: '10:00',
    secondEnd: '12:00',
    expected: true,
  },
  {
    name: 'detects identical intervals',
    firstStart: '09:00',
    firstEnd: '10:00',
    secondStart: '09:00',
    secondEnd: '10:00',
    expected: true,
  },
  {
    name: 'detects when the first interval contains the second',
    firstStart: '08:00',
    firstEnd: '12:00',
    secondStart: '09:00',
    secondEnd: '10:00',
    expected: true,
  },
  {
    name: 'detects when the second interval contains the first',
    firstStart: '09:00',
    firstEnd: '10:00',
    secondStart: '08:00',
    secondEnd: '12:00',
    expected: true,
  },
  {
    name: 'detects overlapping intervals with the same start',
    firstStart: '09:00',
    firstEnd: '11:00',
    secondStart: '09:00',
    secondEnd: '10:00',
    expected: true,
  },
  {
    name: 'detects overlapping intervals with the same end',
    firstStart: '09:00',
    firstEnd: '11:00',
    secondStart: '10:00',
    secondEnd: '11:00',
    expected: true,
  },
]

describe('overlaps — half-open booking intervals [start, end)', () => {
  for (const scenario of cases) {
    it(scenario.name, () => {
      expect(
        overlaps(
          dateAt(scenario.firstStart),
          dateAt(scenario.firstEnd),
          dateAt(scenario.secondStart),
          dateAt(scenario.secondEnd),
        ),
      ).toBe(scenario.expected)
    })
  }
})