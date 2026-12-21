import {
  createContext,
  useCallback,
  useContext,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { Alert, Snackbar } from '@mui/material'
import type { AlertColor } from '@mui/material'

interface Notice {
  id: number
  message: string
  severity: AlertColor
}

type Notify = (message: string, severity?: AlertColor) => void

const NotificationContext = createContext<Notify | null>(null)

export function NotificationProvider({
  children,
}: {
  children: ReactNode
}) {
  const [notice, setNotice] = useState<Notice | null>(null)

  const notify = useCallback<Notify>(
    (message, severity = 'success') => {
      setNotice({
        id: Date.now(),
        message,
        severity,
      })
    },
    [],
  )

  const close = () => setNotice(null)

  return (
    <NotificationContext.Provider value={notify}>
      {children}

      <Snackbar
        key={notice?.id}
        open={notice !== null}
        autoHideDuration={4500}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        onClose={(_, reason) => {
          if (reason !== 'clickaway') close()
        }}
      >
        <Alert
          severity={notice?.severity ?? 'success'}
          variant="filled"
          onClose={close}
          sx={{ maxWidth: 500 }}
        >
          {notice?.message}
        </Alert>
      </Snackbar>
    </NotificationContext.Provider>
  )
}

export function useNotify(): Notify {
  const context = useContext(NotificationContext)

  if (!context) {
    throw new Error('NotificationProvider не подключён.')
  }

  return context
}
