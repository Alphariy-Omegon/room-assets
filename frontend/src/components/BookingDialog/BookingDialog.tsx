import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { FormEvent } from 'react'
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import Groups2Outlined from '@mui/icons-material/Groups2Outlined'
import { bookingsApi, getErrorMessage, roomsApi } from '@/api'
import { useNotify } from '@/context/NotificationContext'
import { useRequest } from '@/hooks/useRequest'
import {
  DialogHeading,
  ErrorState,
} from '@/components/Common'
import {
  formatInterval,
  getInitialInterval,
  getTimeZone,
  toLocalInput,
  toUtcIso,
} from '@/utils/date'
import type {
  AvailabilityInput,
  AvailabilityResult,
  Booking,
  BookingInput,
  Room,
} from '@/types'

interface Props {
  booking?: Booking
  initialRoom?: Room
  initialStart?: string
  initialEnd?: string
  onClose: () => void
  onSaved: () => void
}

interface CheckState {
  key: string
  result?: AvailabilityResult
  error?: string
}

export function BookingDialog({
  booking,
  initialRoom,
  initialStart,
  initialEnd,
  onClose,
  onSaved,
}: Props) {
  const notify = useNotify()
  const [defaults] = useState(getInitialInterval)

  const loader = useCallback(() => roomsApi.all(), [])
  const rooms = useRequest(loader)

  const [title, setTitle] = useState(booking?.title ?? '')
  const [roomId, setRoomId] = useState(
    booking?.roomId ?? initialRoom?.id ?? '',
  )

  const [startAt, setStartAt] = useState(
    booking
      ? toLocalInput(booking.startAt)
      : initialStart || defaults.startAt,
  )

  const [endAt, setEndAt] = useState(
    booking
      ? toLocalInput(booking.endAt)
      : initialEnd || defaults.endAt,
  )

  const [participants, setParticipants] = useState(
    String(booking?.participantsCount ?? 1),
  )

  const [comment, setComment] = useState(booking?.comment ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [check, setCheck] = useState<CheckState | null>(null)
  const [retry, setRetry] = useState(0)

  const selectedRoom =
    rooms.data?.find((room) => room.id === roomId) ??
    (initialRoom?.id === roomId ? initialRoom : null)

  const validation = useMemo(() => {
    if (!roomId || !startAt || !endAt || !participants) {
      return { message: '', payload: null }
    }

    if (!selectedRoom) {
      return {
        message: rooms.loading ? '' : 'Выберите существующую аудиторию.',
        payload: null,
      }
    }

    if (selectedRoom.maintenance) {
      return {
        message: 'Аудитория находится на обслуживании.',
        payload: null,
      }
    }

    const count = Number(participants)

    if (!Number.isInteger(count) || count < 1) {
      return {
        message: 'Укажите положительное целое число участников.',
        payload: null,
      }
    }

    if (count > selectedRoom.capacity) {
      return {
        message: `Вместимость аудитории — ${selectedRoom.capacity} чел.`,
        payload: null,
      }
    }

    try {
      const start =
        booking && startAt === toLocalInput(booking.startAt)
          ? booking.startAt
          : toUtcIso(startAt)

      const end =
        booking && endAt === toLocalInput(booking.endAt)
          ? booking.endAt
          : toUtcIso(endAt)

      if (Date.parse(start) >= Date.parse(end)) {
        return {
          message: 'Окончание должно быть позже начала.',
          payload: null,
        }
      }

      if (
        Date.parse(start) < Date.now() &&
        (!booking || start !== booking.startAt)
      ) {
        return {
          message: 'Нельзя создать бронирование в прошлом.',
          payload: null,
        }
      }

      if (Date.parse(end) <= Date.now()) {
        return {
          message: 'Бронирование не может завершаться в прошлом.',
          payload: null,
        }
      }

      const payload: AvailabilityInput = {
        roomId,
        startAt: start,
        endAt: end,
        participantsCount: count,
        ...(booking ? { bookingId: booking.id } : {}),
      }

      return { message: '', payload }
    } catch (reason) {
      return {
        message: getErrorMessage(reason),
        payload: null,
      }
    }
  }, [
    roomId,
    startAt,
    endAt,
    participants,
    selectedRoom,
    booking,
    rooms.loading,
  ])

  const checkKey = validation.payload
    ? JSON.stringify(validation.payload)
    : ''

  useEffect(() => {
    const payload = validation.payload

    if (!payload) {
      setCheck(null)
      return
    }

    const controller = new AbortController()

    setCheck(null)

    const timer = window.setTimeout(() => {
      void bookingsApi
        .availability(payload, controller.signal)
        .then((result) => {
          if (!controller.signal.aborted) {
            setCheck({ key: checkKey, result })
          }
        })
        .catch((reason: unknown) => {
          if (!controller.signal.aborted) {
            setCheck({
              key: checkKey,
              error: getErrorMessage(reason),
            })
          }
        })
    }, 400)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [validation, checkKey, retry])

  const currentCheck = check?.key === checkKey ? check : null
  const available = currentCheck?.result?.available === true

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (busy) return

    setError('')

    if (!title.trim()) {
      setError('Укажите название мероприятия.')
      return
    }

    const interval = validation.payload

    if (!interval || !available) {
      setError(
        validation.message ||
          'Сначала выберите доступную аудиторию и время.',
      )
      return
    }

    if (!booking && Date.parse(interval.startAt) < Date.now()) {
      setError('Время начала уже прошло. Выберите другой интервал.')
      return
    }

    const payload: BookingInput = {
      title: title.trim(),
      roomId,
      startAt: interval.startAt,
      endAt: interval.endAt,
      participantsCount: Number(participants),
      comment: comment.trim(),
    }

    setBusy(true)

    try {
      if (booking) {
        await bookingsApi.update(booking.id, payload)
        notify('Бронирование изменено.')
      } else {
        await bookingsApi.create(payload)
        notify('Аудитория успешно забронирована.')
      }

      onSaved()
    } catch (reason) {
      setError(getErrorMessage(reason))
      setCheck(null)
      setRetry((value) => value + 1)
    } finally {
      setBusy(false)
    }
  }

  function close() {
    if (!busy) onClose()
  }

  return (
    <Dialog open fullWidth maxWidth="sm" onClose={close}>
      <form onSubmit={submit}>
        <DialogHeading onClose={close} disabled={busy}>
          {booking ? 'Редактирование брони' : 'Новое бронирование'}
        </DialogHeading>

        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <TextField
              required
              autoFocus
              label="Название мероприятия"
              placeholder="Например, лекция по информатике"
              value={title}
              disabled={busy}
              onChange={(event) => setTitle(event.target.value)}
              fullWidth
            />

            {rooms.error && (
              <ErrorState message={rooms.error} onRetry={rooms.reload} />
            )}

            <Box>
              <Autocomplete
                options={rooms.data ?? []}
                value={selectedRoom}
                disabled={busy}
                loading={rooms.loading}
                loadingText="Загрузка аудиторий…"
                noOptionsText="Аудитории не найдены"
                isOptionEqualToValue={(a, b) => a.id === b.id}
                getOptionLabel={(room) => `${room.code} — ${room.name}`}
                getOptionDisabled={(room) => room.maintenance}
                onChange={(_, room) => setRoomId(room?.id ?? '')}
                renderOption={(props, room) => {
                  const { key, ...rest } = props

                  return (
                    <li key={key} {...rest}>
                      <Box>
                        <Typography variant="body2" fontWeight={600}>
                          {room.code} — {room.name}
                        </Typography>

                        <Typography variant="caption" color="text.secondary">
                          {room.capacity} мест
                          {room.maintenance ? ' · На обслуживании' : ''}
                        </Typography>
                      </Box>
                    </li>
                  )
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    required
                    label="Аудитория"
                  />
                )}
              />

              {selectedRoom && (
                <Stack
                  direction="row"
                  spacing={0.8}
                  alignItems="center"
                  sx={{ mt: 1 }}
                >
                  <Groups2Outlined fontSize="small" color="action" />

                  <Typography variant="body2" color="text.secondary">
                    Вместимость: {selectedRoom.capacity} чел.
                  </Typography>
                </Stack>
              )}
            </Box>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: '1fr 1fr',
                },
                gap: 2,
              }}
            >
              <TextField
                required
                type="datetime-local"
                label="Начало"
                value={startAt}
                disabled={busy}
                slotProps={{ inputLabel: { shrink: true } }}
                onChange={(event) => setStartAt(event.target.value)}
              />

              <TextField
                required
                type="datetime-local"
                label="Окончание"
                value={endAt}
                disabled={busy}
                slotProps={{ inputLabel: { shrink: true } }}
                onChange={(event) => setEndAt(event.target.value)}
              />
            </Box>

            <Typography variant="caption" color="text.secondary">
              Местное время · {getTimeZone()}
            </Typography>

            <TextField
              required
              type="number"
              label="Количество участников"
              value={participants}
              disabled={busy}
              slotProps={{ htmlInput: { min: 1, step: 1 } }}
              onChange={(event) => setParticipants(event.target.value)}
            />

            {validation.message ? (
              <Alert severity="warning">{validation.message}</Alert>
            ) : validation.payload && !currentCheck ? (
              <Alert
                severity="info"
                icon={<CircularProgress size={19} />}
              >
                Проверяем доступность аудитории…
              </Alert>
            ) : currentCheck?.error ? (
              <ErrorState
                message={currentCheck.error}
                onRetry={() => setRetry((value) => value + 1)}
              />
            ) : currentCheck?.result?.available ? (
              <Alert severity="success">
                Аудитория свободна на выбранное время.
              </Alert>
            ) : currentCheck?.result ? (
              <Alert severity="error">
                {currentCheck.result.reason ||
                  'Аудитория недоступна на выбранное время.'}

                {currentCheck.result.conflict && (
                  <Typography variant="body2" sx={{ mt: 0.5 }}>
                    Занято:{' '}
                    {formatInterval(
                      currentCheck.result.conflict.startAt,
                      currentCheck.result.conflict.endAt,
                    )}
                  </Typography>
                )}
              </Alert>
            ) : null}

            <TextField
              fullWidth
              multiline
              minRows={3}
              label="Комментарий"
              value={comment}
              disabled={busy}
              placeholder="Дополнительная информация о мероприятии"
              onChange={(event) => setComment(event.target.value)}
            />

            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button color="inherit" onClick={close} disabled={busy}>
            Отмена
          </Button>

          <Button
            type="submit"
            variant="contained"
            loading={busy}
            disabled={
              !available ||
              !title.trim() ||
              rooms.loading ||
              Boolean(rooms.error)
            }
          >
            {booking ? 'Сохранить' : 'Забронировать'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
