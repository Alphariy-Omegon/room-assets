import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  Alert,
  Box,
  Button,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import DomainRounded from '@mui/icons-material/DomainRounded'
import AlternateEmailRounded from '@mui/icons-material/AlternateEmailRounded'
import LockOutlined from '@mui/icons-material/LockOutlined'
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined'
import VisibilityOffOutlined from '@mui/icons-material/VisibilityOffOutlined'
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded'
import EventAvailableRounded from '@mui/icons-material/EventAvailableRounded'
import FactCheckOutlined from '@mui/icons-material/FactCheckOutlined'
import DevicesOutlined from '@mui/icons-material/DevicesOutlined'
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlined from '@mui/icons-material/LightModeOutlined'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { getErrorMessage } from '@/api'
import { APP_TITLE } from '@/config/env'
import styles from './Login.module.css'

const features = [
  {
    icon: EventAvailableRounded,
    text: 'Бронирование аудиторий и проверка доступности',
  },
  {
    icon: DevicesOutlined,
    text: 'Учёт оборудования и оснащения помещений',
  },
  {
    icon: FactCheckOutlined,
    text: 'Контроль расписания без пересечений',
  },
]

export function Login() {
  const { login } = useAuth()
  const { mode, toggleTheme } = useSettings()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (busy) return

    if (!email.trim() || !password) {
      setError('Введи электронную почту и пароль.')
      return
    }

    setBusy(true)
    setError('')

    try {
      await login({
        email: email.trim().toLowerCase(),
        password,
      })
    } catch (reason) {
      setError(getErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.root}>
      <section className={styles.visual}>
        <div className={styles.brand}>
          <span className={styles.brandIcon}>
            <DomainRounded sx={{ fontSize: 31 }} />
          </span>

          {APP_TITLE}
        </div>

        <div className={styles.intro}>
          <h1>
            Аудитории
            <br />
            и расписание
            <br />
            в одном месте
          </h1>

          <p>
            Единая система управления учебными помещениями,
            оборудованием и бронированиями.
          </p>

          <Box sx={{ mt: 5 }}>
            {features.map(({ icon: Icon, text }) => (
              <div className={styles.feature} key={text}>
                <span className={styles.featureIcon}>
                  <Icon />
                </span>

                <span className={styles.featureText}>{text}</span>
              </div>
            ))}
          </Box>
        </div>

        <div className={styles.footer}>
          Room & Assets · Информационная система
        </div>
      </section>

      <Box
        component="main"
        className={styles.formArea}
        sx={{ bgcolor: 'background.paper' }}
      >
        <div className={styles.themeButton}>
          <Tooltip title="Переключить тему">
            <IconButton
              aria-label="Переключить тему"
              onClick={toggleTheme}
            >
              {mode === 'light' ? (
                <DarkModeOutlined />
              ) : (
                <LightModeOutlined />
              )}
            </IconButton>
          </Tooltip>
        </div>

        <form className={styles.form} onSubmit={submit}>
          <Stack spacing={3}>
            <Box>
              <Typography
                component="h2"
                variant="h4"
                sx={{ fontSize: '2rem', mb: 1.3 }}
              >
                Вход в систему
              </Typography>

              <Typography color="text.secondary">
                Введите данные своей учётной записи
              </Typography>
            </Box>

            {error && (
              <Alert severity="error" onClose={() => setError('')}>
                {error}
              </Alert>
            )}

            <TextField
              fullWidth
              required
              size="medium"
              type="email"
              label="Электронная почта"
              placeholder="name@example.com"
              autoComplete="username"
              value={email}
              disabled={busy}
              onChange={(event) => setEmail(event.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <AlternateEmailRounded fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
            />

            <TextField
              fullWidth
              required
              size="medium"
              type={visible ? 'text' : 'password'}
              label="Пароль"
              autoComplete="current-password"
              value={password}
              disabled={busy}
              onChange={(event) => setPassword(event.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockOutlined fontSize="small" />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={
                          visible ? 'Скрыть пароль' : 'Показать пароль'
                        }
                        edge="end"
                        onClick={() => setVisible(!visible)}
                        onMouseDown={(event) => event.preventDefault()}
                      >
                        {visible ? (
                          <VisibilityOffOutlined fontSize="small" />
                        ) : (
                          <VisibilityOutlined fontSize="small" />
                        )}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />

            <Button
              type="submit"
              variant="contained"
              fullWidth
              loading={busy}
              endIcon={<ArrowForwardRounded />}
              sx={{ minHeight: 52, fontSize: '1rem' }}
            >
              Войти
            </Button>

            <Box
              sx={{
                bgcolor: 'action.hover',
                borderRadius: 2.5,
                p: 2,
              }}
            >
              <Typography variant="subtitle2" sx={{ mb: 0.8 }}>
                Демонстрационные учётные записи
              </Typography>

              <Stack spacing={0.6}>
                {[
                  ['admin@room.local', 'Администратор'],
                  ['user@room.local', 'Пользователь'],
                ].map(([address = '', role = '']) => (
                  <Stack
                    key={address}
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    flexWrap="wrap"
                  >
                    <Button
                      size="small"
                      disabled={busy}
                      onClick={() => {
                        setEmail(address)
                        setPassword('')
                        setError('')
                      }}
                      sx={{
                        minHeight: 28,
                        px: 0.3,
                        fontSize: '0.82rem',
                      }}
                    >
                      {address}
                    </Button>

                    <Typography variant="caption" color="text.secondary">
                      {role}
                    </Typography>
                  </Stack>
                ))}
              </Stack>

              <Typography
                variant="caption"
                color="text.secondary"
                component="p"
                sx={{ mt: 1 }}
              >
                Нажмите на адрес для заполнения поля почты.
              </Typography>
            </Box>
          </Stack>
        </form>
      </Box>
    </div>
  )
}
