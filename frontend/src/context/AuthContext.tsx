import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import {
  authApi,
  getErrorMessage,
  SESSION_EXPIRED_EVENT,
} from '@/api'
import { clearToken, getToken, saveToken } from '@/utils/storage'
import type { LoginPayload, User } from '@/types'

interface AuthContextValue {
  user: User | null
  isAdmin: boolean
  isAuthenticated: boolean
  loading: boolean
  sessionError: string
  login: (payload: LoginPayload) => Promise<void>
  logout: () => Promise<void>
  updateName: (name: string) => Promise<void>
  restore: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({
  children,
}: {
  children: ReactNode
}) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [sessionError, setSessionError] = useState('')
  const operation = useRef(0)

  const reset = useCallback(() => {
    operation.current += 1
    clearToken()
    setUser(null)
    setLoading(false)
    setSessionError('')
  }, [])

  const restore = useCallback(async () => {
    const token = getToken()
    const requestId = ++operation.current

    if (!token) {
      setUser(null)
      setLoading(false)
      setSessionError('')
      return
    }

    setLoading(true)
    setSessionError('')

    try {
      const profile = await authApi.me()

      if (
        operation.current === requestId &&
        getToken() === token
      ) {
        setUser(profile)
      }
    } catch (error) {
      if (operation.current === requestId && getToken()) {
        setSessionError(getErrorMessage(error))
      }
    } finally {
      if (operation.current === requestId) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED_EVENT, reset)
    void restore()

    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, reset)
      operation.current += 1
    }
  }, [reset, restore])

  const login = useCallback(async (payload: LoginPayload) => {
    const requestId = ++operation.current
    const result = await authApi.login(payload)

    if (operation.current !== requestId) return

    saveToken(result.token)
    setUser(result.user)
    setSessionError('')
    setLoading(false)
  }, [])

  const logout = useCallback(async () => {
    try {
      if (getToken()) {
        await authApi.logout()
      }
    } catch {
      // Локальный выход возможен даже при недоступном сервере.
    } finally {
      reset()
    }
  }, [reset])

  const updateName = useCallback(async (name: string) => {
    const token = getToken()
    const profile = await authApi.updateName(name)

    if (token && token === getToken()) {
      setUser(profile)
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAdmin: user?.role === 'ADMIN',
      isAuthenticated: user !== null,
      loading,
      sessionError,
      login,
      logout,
      updateName,
      restore,
    }),
    [user, loading, sessionError, login, logout, updateName, restore],
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('AuthProvider не подключён.')
  }

  return context
}
