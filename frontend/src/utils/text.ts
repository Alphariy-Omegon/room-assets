import type { Role } from '@/types'

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

export function getRoleLabel(role: Role): string {
  return role === 'ADMIN'
    ? 'Администратор'
    : 'Пользователь'
}

export function plural(
  count: number,
  one: string,
  few: string,
  many: string,
): string {
  const last = Math.abs(count) % 10
  const lastTwo = Math.abs(count) % 100

  if (lastTwo >= 11 && lastTwo <= 19) return many
  if (last === 1) return one
  if (last >= 2 && last <= 4) return few

  return many
}
