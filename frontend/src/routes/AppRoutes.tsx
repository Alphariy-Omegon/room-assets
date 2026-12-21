import {
  Box,
  Button,
  Card,
  Stack,
  Typography,
} from '@mui/material'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Header } from '@/components/Header'
import { ErrorState, LoadingState } from '@/components/Common'
import { useAuth } from '@/context/AuthContext'
import { Login } from '@/pages/Login'
import { Settings } from '@/pages/Settings'
import { Catalog } from '@/pages/Catalog'
import { Bookings } from '@/pages/Bookings'

export function AppRoutes() {
  const {
    loading,
    isAuthenticated,
    sessionError,
    restore,
    logout,
  } = useAuth()

  if (loading) {
    return (
      <LoadingState
        fullScreen
        message="Проверка авторизации…"
      />
    )
  }

  if (sessionError) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          p: 3,
        }}
      >
        <Card sx={{ maxWidth: 520, p: 3 }}>
          <Stack spacing={2}>
            <Typography variant="h6">
              Не удалось восстановить сеанс
            </Typography>

            <ErrorState message={sessionError} />

            <Stack direction="row" spacing={1}>
              <Button
                variant="contained"
                onClick={() => void restore()}
              >
                Повторить
              </Button>

              <Button onClick={() => void logout()}>
                Войти заново
              </Button>
            </Stack>
          </Stack>
        </Card>
      </Box>
    )
  }

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
      </Routes>
    )
  }

  return (
    <>
      <Header />

      <main className="app-content">
        <Routes>
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/settings" element={<Settings />} />

          <Route
            path="*"
            element={<Navigate to="/catalog" replace />}
          />
        </Routes>
      </main>
    </>
  )
}
