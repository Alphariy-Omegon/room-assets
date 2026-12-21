const TOKEN_KEY = 'rb:session'
const THEME_KEY = 'rb:theme'
const PAGE_SIZE_KEY = 'rb:pageSize'

export type ThemeMode = 'light' | 'dark'

export function getToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function saveToken(token: string): void {
  sessionStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  try {
    sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    // Хранилище браузера может быть недоступно.
  }
}

export function getThemeMode(): ThemeMode {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark'
      ? 'dark'
      : 'light'
  } catch {
    return 'light'
  }
}

export function saveThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, mode)
  } catch {
    // Настройки продолжат работать в памяти.
  }
}

export function getPageSize(): number {
  try {
    const value = Number(localStorage.getItem(PAGE_SIZE_KEY))
    return [5, 10, 20, 50].includes(value) ? value : 10
  } catch {
    return 10
  }
}

export function savePageSize(value: number): void {
  try {
    localStorage.setItem(PAGE_SIZE_KEY, String(value))
  } catch {
    // Настройки продолжат работать в памяти.
  }
}
