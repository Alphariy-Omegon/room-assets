import type { ReactNode } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material'
import type { IconButtonProps } from '@mui/material'
import RefreshRounded from '@mui/icons-material/RefreshRounded'
import CloseRounded from '@mui/icons-material/CloseRounded'
import SearchOffRounded from '@mui/icons-material/SearchOffRounded'
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded'
import type { BookingStatus, RoomStatus } from '@/types'

interface PageHeadingProps {
  title: string
  description?: string
  action?: ReactNode
}

export function PageHeading({
  title,
  description,
  action,
}: PageHeadingProps) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      justifyContent="space-between"
      alignItems={{ xs: 'stretch', sm: 'center' }}
    >
      <Box>
        <Typography variant="h4" component="h1">
          {title}
        </Typography>

        {description && (
          <Typography
            color="text.secondary"
            variant="body2"
            sx={{ mt: 0.7 }}
          >
            {description}
          </Typography>
        )}
      </Box>

      {action}
    </Stack>
  )
}

export function LoadingState({
  message = 'Загрузка данных…',
  fullScreen = false,
}: {
  message?: string
  fullScreen?: boolean
}) {
  return (
    <Stack
      spacing={2}
      alignItems="center"
      justifyContent="center"
      sx={{
        minHeight: fullScreen ? '100vh' : 210,
        p: 3,
      }}
    >
      <CircularProgress size={34} thickness={4} />

      <Typography variant="body2" color="text.secondary">
        {message}
      </Typography>
    </Stack>
  )
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
  return (
    <Alert
      severity="error"
      action={
        onRetry ? (
          <Button
            color="inherit"
            size="small"
            startIcon={<RefreshRounded />}
            onClick={onRetry}
          >
            Повторить
          </Button>
        ) : undefined
      }
    >
      {message}
    </Alert>
  )
}

export function EmptyState({
  title = 'Ничего не найдено',
  description = 'Попробуй изменить параметры поиска или фильтры.',
  action,
}: {
  title?: string
  description?: string
  action?: ReactNode
}) {
  return (
    <Stack
      alignItems="center"
      justifyContent="center"
      spacing={1.5}
      sx={{ py: 7, px: 3, textAlign: 'center' }}
    >
      <Box
        sx={{
          bgcolor: 'action.hover',
          color: 'text.secondary',
          width: 64,
          height: 64,
          borderRadius: 4,
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <SearchOffRounded sx={{ fontSize: 34 }} />
      </Box>

      <Typography variant="h6">{title}</Typography>

      <Typography variant="body2" color="text.secondary">
        {description}
      </Typography>

      {action}
    </Stack>
  )
}

interface ActionButtonProps extends IconButtonProps {
  label: string
}

export function ActionButton({
  label,
  children,
  ...props
}: ActionButtonProps) {
  return (
    <Tooltip title={label}>
      <span>
        <IconButton
          size="small"
          aria-label={label}
          {...props}
        >
          {children}
        </IconButton>
      </span>
    </Tooltip>
  )
}

export function DialogHeading({
  children,
  onClose,
  disabled = false,
}: {
  children: ReactNode
  onClose: () => void
  disabled?: boolean
}) {
  return (
    <DialogTitle
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 2,
      }}
    >
      {children}

      <IconButton
        aria-label="Закрыть"
        onClick={onClose}
        disabled={disabled}
        size="small"
      >
        <CloseRounded />
      </IconButton>
    </DialogTitle>
  )
}

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  onClose: () => void
  onConfirm: () => void
  busy?: boolean
  error?: string
  confirmText?: string
}

export function ConfirmDialog({
  open,
  title,
  message,
  onClose,
  onConfirm,
  busy = false,
  error,
  confirmText = 'Удалить',
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      maxWidth="xs"
      fullWidth
      onClose={busy ? undefined : onClose}
    >
      <DialogTitle>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <DeleteOutlineRounded color="error" />
          <span>{title}</span>
        </Stack>
      </DialogTitle>

      <DialogContent>
        <Stack spacing={2}>
          <Typography color="text.secondary" variant="body2">
            {message}
          </Typography>

          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={busy} color="inherit">
          Отмена
        </Button>

        <Button
          variant="contained"
          color="error"
          onClick={onConfirm}
          loading={busy}
        >
          {confirmText}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const roomLabels: Record<RoomStatus, string> = {
  available: 'Доступна',
  booked: 'Забронирована',
  maintenance: 'На обслуживании',
}

const bookingLabels: Record<BookingStatus, string> = {
  upcoming: 'Предстоит',
  active: 'Идёт сейчас',
  completed: 'Завершено',
}

export function StatusChip({
  status,
}: {
  status: RoomStatus | BookingStatus
}) {
  const label =
    status in roomLabels
      ? roomLabels[status as RoomStatus]
      : bookingLabels[status as BookingStatus]

  const tone =
    status === 'available' || status === 'active'
      ? 'success'
      : status === 'booked'
        ? 'warning'
        : status === 'upcoming'
          ? 'primary'
          : 'neutral'

  return (
    <Chip
      size="small"
      label={label}
      sx={(theme) => {
        const dark = theme.palette.mode === 'dark'

        const colors = {
          success: {
            background: dark ? '#15392F' : '#E8F8EF',
            text: dark ? '#73E6A3' : '#15803D',
          },
          warning: {
            background: dark ? '#49351B' : '#FFF3DD',
            text: dark ? '#FBC86A' : '#B45309',
          },
          primary: {
            background: dark ? '#203A64' : '#EAF1FF',
            text: dark ? '#9BC0FF' : '#2459C7',
          },
          neutral: {
            background: dark ? '#2B3850' : '#EEF2F7',
            text: dark ? '#BCC9DD' : '#526279',
          },
        }

        return {
          backgroundColor: colors[tone].background,
          color: colors[tone].text,
          fontWeight: 600,
          '& .MuiChip-label': {
            display: 'flex',
            alignItems: 'center',
            gap: 0.8,
          },
          '& .MuiChip-label::before': {
            content: '""',
            width: 6,
            height: 6,
            borderRadius: '50%',
            backgroundColor: 'currentColor',
          },
        }
      }}
    />
  )
}
