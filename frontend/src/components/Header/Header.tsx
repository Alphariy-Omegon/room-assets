import { useState } from 'react'
import {
  AppBar,
  Avatar,
  Box,
  ButtonBase,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material'
import DomainRounded from '@mui/icons-material/DomainRounded'
import ListAltOutlined from '@mui/icons-material/ListAltOutlined'
import EventNoteOutlined from '@mui/icons-material/EventNoteOutlined'
import SettingsOutlined from '@mui/icons-material/SettingsOutlined'
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlined from '@mui/icons-material/LightModeOutlined'
import KeyboardArrowDownRounded from '@mui/icons-material/KeyboardArrowDownRounded'
import LogoutRounded from '@mui/icons-material/LogoutRounded'
import PersonOutlineRounded from '@mui/icons-material/PersonOutlineRounded'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { APP_TITLE } from '@/config/env'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { getInitials, getRoleLabel } from '@/utils/text'
import styles from './Header.module.css'

const navigation = [
  {
    path: '/catalog',
    label: 'Каталог аудиторий',
    icon: ListAltOutlined,
  },
  {
    path: '/bookings',
    label: 'Управление бронированиями',
    icon: EventNoteOutlined,
  },
  {
    path: '/settings',
    label: 'Настройки',
    icon: SettingsOutlined,
  },
]

export function Header() {
  const { user, logout } = useAuth()
  const { mode, toggleTheme } = useSettings()
  const location = useLocation()
  const navigate = useNavigate()

  const [anchor, setAnchor] = useState<HTMLElement | null>(null)

  if (!user) return null

  const closeMenu = () => setAnchor(null)

  const themeLabel =
    mode === 'light'
      ? 'Включить тёмную тему'
      : 'Включить светлую тему'

  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{
        bgcolor: 'background.paper',
        borderBottom: 1,
        borderColor: 'divider',
        zIndex: (theme) => theme.zIndex.appBar,
      }}
    >
      <div className={styles.inner}>
        <Link to="/catalog" className={styles.brand}>
          <span className={styles.logo}>
            <DomainRounded sx={{ fontSize: 26 }} />
          </span>

          {APP_TITLE}
        </Link>

        <nav
          className={styles.navigation}
          aria-label="Основная навигация"
        >
          {navigation.map((item) => {
            const active = location.pathname === item.path
            const Icon = item.icon

            return (
              <Box
                component={Link}
                to={item.path}
                key={item.path}
                aria-current={active ? 'page' : undefined}
                className={clsx(
                  styles.link,
                  active && styles.active,
                )}
                sx={{
                  color: active ? 'primary.main' : 'text.secondary',
                  '&:hover': { color: 'primary.main' },
                }}
              >
                <Icon fontSize="small" />
                {item.label}
              </Box>
            )
          })}
        </nav>

        <div className={styles.profile}>
          <Tooltip title={themeLabel}>
            <IconButton onClick={toggleTheme} aria-label={themeLabel}>
              {mode === 'light' ? (
                <DarkModeOutlined fontSize="small" />
              ) : (
                <LightModeOutlined fontSize="small" />
              )}
            </IconButton>
          </Tooltip>

          <ButtonBase
            onClick={(event) => setAnchor(event.currentTarget)}
            aria-label="Меню пользователя"
            aria-haspopup="menu"
            aria-expanded={Boolean(anchor)}
            sx={{
              borderRadius: 2,
              p: 0.6,
              gap: 1.2,
              textAlign: 'left',
              '&:hover': { bgcolor: 'action.hover' },
            }}
          >
            <Avatar
              sx={{
                width: 38,
                height: 38,
                fontSize: 14,
                fontWeight: 700,
                bgcolor: mode === 'light' ? '#E5EEFF' : '#243F6C',
                color: 'primary.main',
              }}
            >
              {getInitials(user.name)}
            </Avatar>

            <Stack
              sx={{
                display: { xs: 'none', sm: 'flex', md: 'none', lg: 'flex' },
                maxWidth: 160,
              }}
            >
              <Typography variant="body2" fontWeight={650} noWrap>
                {user.name}
              </Typography>

              <Typography variant="caption" color="text.secondary">
                {getRoleLabel(user.role)}
              </Typography>
            </Stack>

            <KeyboardArrowDownRounded
              fontSize="small"
              color="action"
              sx={{ display: { xs: 'none', sm: 'block' } }}
            />
          </ButtonBase>
        </div>

        <Menu
          anchorEl={anchor}
          open={Boolean(anchor)}
          onClose={closeMenu}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          slotProps={{
            paper: { sx: { minWidth: 235, mt: 1 } },
          }}
        >
          <Box sx={{ px: 2, py: 1.5 }}>
            <Typography variant="subtitle2">{user.name}</Typography>
            <Typography variant="body2" color="text.secondary">
              {user.email}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {getRoleLabel(user.role)}
            </Typography>
          </Box>

          <Divider />

          <MenuItem
            onClick={() => {
              closeMenu()
              void navigate('/settings')
            }}
          >
            <ListItemIcon>
              <PersonOutlineRounded fontSize="small" />
            </ListItemIcon>
            Мой профиль
          </MenuItem>

          <MenuItem
            onClick={() => {
              closeMenu()
              void logout()
            }}
            sx={{ color: 'error.main' }}
          >
            <ListItemIcon>
              <LogoutRounded fontSize="small" color="error" />
            </ListItemIcon>
            Выйти
          </MenuItem>
        </Menu>
      </div>
    </AppBar>
  )
}
