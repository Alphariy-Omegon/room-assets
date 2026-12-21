import { invalid } from './errors.js'

export function parseDate(value: string): Date {
  const date = new Date(value)

  if (!Number.isFinite(date.getTime())) {
    invalid('Некорректная дата или время')
  }

  return date
}

export function validateInterval(
  startAt: Date,
  endAt: Date,
): void {
  if (endAt.getTime() <= startAt.getTime()) {
    invalid('Время окончания должно быть позже времени начала')
  }
}

export function overlaps(
  firstStart: Date,
  firstEnd: Date,
  secondStart: Date,
  secondEnd: Date,
): boolean {
  return firstStart < secondEnd && firstEnd > secondStart
}

export function bookingStatus(
  startAt: Date,
  endAt: Date,
  now = new Date(),
): 'upcoming' | 'active' | 'completed' {
  if (endAt <= now) return 'completed'
  if (startAt <= now) return 'active'

  return 'upcoming'
}
