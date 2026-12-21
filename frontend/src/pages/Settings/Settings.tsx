import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  Divider,
  MenuItem,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import PersonOutlineRounded from '@mui/icons-material/PersonOutlineRounded'
import LightModeOutlined from '@mui/icons-material/LightModeOutlined'
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined'
import TuneRounded from '@mui/icons-material/TuneRounded'
import LanguageRounded from '@mui/icons-material/LanguageRounded'
import LogoutRounded from '@mui/icons-material/LogoutRounded'
import SaveOutlined from '@mui/icons-material/SaveOutlined'
import { PageHeading } from '@/components/Common'
import { EquipmentManager } from '@/components/EquipmentManager'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { useNotify } from '@/context/NotificationContext'
import { getInitials, getRoleLabel } from '@/utils/text'
import { getTimeZone } from '@/utils/date'
import { getErrorMessage } from '@/api'
import type { ThemeMode } from '@/utils/storage'

export function Settings() {
  const { user, isAdmin, updateName, logout } = useAuth()
  const { mode, setMode, pageSize, setPageSize } = useSettings()
  const notify = useNotify()

  const [name, setName] = useState(user?.name ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setName(user?.name ?? '')
  }, [user?.name])

  if (!user) return null

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (busy) return

    if (!name.trim()) {
      setError('Введите имя пользователя.')
      return
    }

    setBusy(true)
    setError('')

    try {
      await updateName(name.trim())
      notify('Профиль успешно обновлён.')
    } catch (reason) {
      setError(getErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="app-page">
      <PageHeading
        title="Настройки"
        description="Профиль пользователя и параметры интерфейса"
      />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            md: '1fr 1fr',
          },
          gap: 3,
        }}
      >
        <Card sx={{ p: { xs: 2.5, sm: 3 } }}>
          <form onSubmit={saveProfile}>
            <Stack spacing={3}>
              <Stack direction="row" spacing={1.2} alignItems="center">
                <PersonOutlineRounded color="primary" />
                <Typography variant="h6">Мой профиль</Typography>
              </Stack>

              <Stack direction="row" alignItems="center" spacing={2}>
                <Avatar
                  sx={{
                    width: 64,
                    height: 64,
                    bgcolor: mode === 'light' ? '#E5EEFF' : '#243F6C',
                    color: 'primary.main',
                    fontWeight: 700,
                    fontSize: 23,
                  }}
                >
                  {getInitials(user.name)}
                </Avatar>

                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle1" noWrap>
                    {user.name}
                  </Typography>

                  <Chip
                    size="small"
                    color={isAdmin ? 'primary' : 'default'}
                    variant="outlined"
                    label={getRoleLabel(user.role)}
                    sx={{ mt: 0.5 }}
                  />
                </Box>
              </Stack>

              {error && <Alert severity="error">{error}</Alert>}

              <TextField
                fullWidth
                required
                label="Имя пользователя"
                value={name}
                disabled={busy}
                onChange={(event) => setName(event.target.value)}
              />

              <TextField
                fullWidth
                label="Электронная почта"
                value={user.email}
                slotProps={{ input: { readOnly: true } }}
                helperText="Электронная почта используется для входа."
              />

              <Box>
                <Button
                  type="submit"
                  variant="contained"
                  startIcon={<SaveOutlined />}
                  loading={busy}
                  disabled={name.trim() === user.name}
                >
                  Сохранить изменения
                </Button>
              </Box>
            </Stack>
          </form>
        </Card>

        <Card sx={{ p: { xs: 2.5, sm: 3 } }}>
          <Stack spacing={3}>
            <Stack direction="row" spacing={1.2} alignItems="center">
              <TuneRounded color="primary" />
              <Typography variant="h6">Интерфейс</Typography>
            </Stack>

            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1.4 }}>
                Цветовая тема
              </Typography>

              <ToggleButtonGroup
                value={mode}
                exclusive
                fullWidth
                color="primary"
                onChange={(_, value: ThemeMode | null) => {
                  if (value) setMode(value)
                }}
              >
                <ToggleButton value="light" sx={{ gap: 1 }}>
                  <LightModeOutlined fontSize="small" />
                  Светлая
                </ToggleButton>

                <ToggleButton value="dark" sx={{ gap: 1 }}>
                  <DarkModeOutlined fontSize="small" />
                  Тёмная
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>

            <TextField
              select
              label="Количество строк на странице"
              value={pageSize}
              onChange={(event) => setPageSize(Number(event.target.value))}
              fullWidth
            >
              {[5, 10, 20, 50].map((size) => (
                <MenuItem key={size} value={size}>
                  {size}
                </MenuItem>
              ))}
            </TextField>

            <Divider />

            <Stack direction="row" spacing={1.5} alignItems="center">
              <LanguageRounded color="action" />

              <Box>
                <Typography variant="subtitle2">
                  Часовой пояс
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  {getTimeZone()}
                </Typography>
              </Box>
            </Stack>

            <Typography variant="body2" color="text.secondary">
              Время бронирований автоматически отображается
              в часовом поясе вашего устройства.
            </Typography>
          </Stack>
        </Card>
      </Box>

      {isAdmin && <EquipmentManager />}

      <Card sx={{ p: 3 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          alignItems={{ xs: 'stretch', sm: 'center' }}
          justifyContent="space-between"
          spacing={2}
        >
          <Box>
            <Typography variant="h6">Сеанс пользователя</Typography>

            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.6 }}
            >
              Завершить работу с текущей учётной записью.
            </Typography>
          </Box>

          <Button
            variant="outlined"
            color="error"
            startIcon={<LogoutRounded />}
            onClick={() => void logout()}
          >
            Выйти из системы
          </Button>
        </Stack>
      </Card>
    </div>
  )
}
