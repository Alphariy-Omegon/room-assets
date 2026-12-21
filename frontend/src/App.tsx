import { HashRouter } from 'react-router-dom'
import { SettingsProvider } from '@/context/SettingsContext'
import { NotificationProvider } from '@/context/NotificationContext'
import { AuthProvider } from '@/context/AuthContext'
import { AppRoutes } from '@/routes/AppRoutes'

export function App() {
  return (
    <SettingsProvider>
      <NotificationProvider>
        <AuthProvider>
          <HashRouter>
            <AppRoutes />
          </HashRouter>
        </AuthProvider>
      </NotificationProvider>
    </SettingsProvider>
  )
}
