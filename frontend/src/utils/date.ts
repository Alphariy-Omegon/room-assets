const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

const timeFormatter = new Intl.DateTimeFormat('ru-RU', {
  hour: '2-digit',
  minute: '2-digit',
})

const fullFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

function asDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value)
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function isValidDate(value: string | Date): boolean {
  return Number.isFinite(asDate(value).getTime())
}

export function formatDate(value: string | Date): string {
  const date = asDate(value)
  return isValidDate(date) ? dateFormatter.format(date) : '—'
}

export function formatTime(value: string | Date): string {
  const date = asDate(value)
  return isValidDate(date) ? timeFormatter.format(date) : '—'
}

export function formatDateTime(value: string | Date): string {
  const date = asDate(value)
  return isValidDate(date) ? fullFormatter.format(date) : '—'
}

export function formatInterval(start: string, end: string): string {
  if (formatDate(start) === formatDate(end)) {
    return `${formatDate(start)}, ${formatTime(start)} – ${formatTime(end)}`
  }

  return `${formatDateTime(start)} – ${formatDateTime(end)}`
}

export function toLocalInput(value: string | Date): string {
  const date = asDate(value)

  if (!isValidDate(date)) return ''

  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-` +
    `${pad(date.getDate())}T${pad(date.getHours())}:` +
    `${pad(date.getMinutes())}`
  )
}

export function toUtcIso(value: string): string {
  const date = new Date(value)

  if (!isValidDate(date)) {
    throw new Error('Указаны некорректные дата или время.')
  }

  if (
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) &&
    toLocalInput(date) !== value
  ) {
    throw new Error('Указанное местное время не существует.')
  }

  return date.toISOString()
}

export function localDayStart(value: string): string {
  return toUtcIso(`${value}T00:00`)
}

export function localNextDayStart(value: string): string {
  const date = new Date(`${value}T00:00`)

  if (!isValidDate(date)) {
    throw new Error('Некорректная дата.')
  }

  date.setDate(date.getDate() + 1)
  return date.toISOString()
}

export function getTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}

export function getInitialInterval(): {
  startAt: string
  endAt: string
} {
  const start = new Date()
  start.setSeconds(0, 0)
  start.setMinutes(Math.floor(start.getMinutes() / 30) * 30 + 30)

  const end = new Date(start.getTime() + 60 * 60 * 1000)

  return {
    startAt: toLocalInput(start),
    endAt: toLocalInput(end),
  }
}
