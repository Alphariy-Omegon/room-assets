import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { CssBaseline, ThemeProvider } from '@mui/material'
import { createAppTheme } from '@/config/theme'
import {
  getPageSize,
  getThemeMode,
  savePageSize,
  saveThemeMode,
} from '@/utils/storage'
import type { ThemeMode } from '@/utils/storage'

interface SettingsContextValue {
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
  toggleTheme: () => void
  pageSize: number
  setPageSize: (value: number) => void
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

export function SettingsProvider({
  children,
}: {
  children: ReactNode
}) {
  const [mode, setModeState] = useState<ThemeMode>(getThemeMode)
  const [pageSize, setPageSizeState] = useState(getPageSize)

  const theme = useMemo(() => createAppTheme(mode), [mode])

  const setMode = useCallback((value: ThemeMode) => {
    saveThemeMode(value)
    setModeState(value)
  }, [])

  const toggleTheme = useCallback(() => {
    setMode(mode === 'light' ? 'dark' : 'light')
  }, [mode, setMode])

  const setPageSize = useCallback((value: number) => {
    if (![5, 10, 20, 50].includes(value)) return

    savePageSize(value)
    setPageSizeState(value)
  }, [])

  const value = useMemo(
    () => ({
      mode,
      setMode,
      toggleTheme,
      pageSize,
      setPageSize,
    }),
    [mode, setMode, toggleTheme, pageSize, setPageSize],
  )

  return (
    <SettingsContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline enableColorScheme />
        {children}
      </ThemeProvider>
    </SettingsContext.Provider>
  )
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext)

  if (!context) {
    throw new Error('SettingsProvider не подключён.')
  }

  return context
}
