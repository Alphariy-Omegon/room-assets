import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Card,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import AddRounded from '@mui/icons-material/AddRounded'
import SearchRounded from '@mui/icons-material/SearchRounded'
import RestartAltRounded from '@mui/icons-material/RestartAltRounded'
import RefreshRounded from '@mui/icons-material/RefreshRounded'
import { bookingsApi, getErrorMessage, roomsApi } from '@/api'
import { useSettings } from '@/context/SettingsContext'
import { useNotify } from '@/context/NotificationContext'
import { useRequest } from '@/hooks/useRequest'
import { useDebounce } from '@/hooks/useDebounce'
import {
  formatInterval,
  localDayStart,
  localNextDayStart,
} from '@/utils/date'
import {
  ActionButton,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeading,
} from '@/components/Common'
import { Pagination } from '@/components/Pagination'
import { BookingsTable } from '@/components/BookingsTable'
import { BookingDialog } from '@/components/BookingDialog'
import { BookingDetailsDialog } from '@/components/BookingDetailsDialog'
import type {
  Booking,
  BookingQuery,
  BookingStatus,
  Room,
} from '@/types'

interface BookingFilters {
  search: string
  room: Room | null
  status: BookingStatus | ''
  from: string
  to: string
  mine: boolean
}

function emptyFilters(): BookingFilters {
  return {
    search: '',
    room: null,
    status: '',
    from: '',
    to: '',
    mine: false,
  }
}

export function Bookings() {
  const { pageSize } = useSettings()
  const notify = useNotify()

  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<BookingFilters>(emptyFilters)

  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<Booking | null>(null)
  const [viewing, setViewing] = useState<Booking | null>(null)
  const [deleting, setDeleting] = useState<Booking | null>(null)

  const [busy, setBusy] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const search = useDebounce(filters.search.trim())

  const roomsLoader = useCallback(() => roomsApi.all(), [])
  const rooms = useRequest(roomsLoader)

  const roomId = filters.room?.id
  const { status, mine, from, to } = filters

  function change(patch: Partial<BookingFilters>) {
    setFilters((current) => ({ ...current, ...patch }))
    setPage(1)
  }

  function reset() {
    setFilters(emptyFilters())
    setPage(1)
  }

  const query = useMemo(() => {
    const params: BookingQuery = { page, pageSize }

    if (search) params.q = search
    if (roomId) params.roomId = roomId
    if (status) params.status = status
    if (mine) params.mine = true

    if (from && to && from > to) {
      return {
        params,
        error: 'Начальная дата не может быть позже конечной.',
      }
    }

    try {
      if (from) params.dateFrom = localDayStart(from)
      if (to) params.dateTo = localNextDayStart(to)

      return { params, error: '' }
    } catch (reason) {
      return { params, error: getErrorMessage(reason) }
    }
  }, [page, pageSize, search, roomId, status, mine, from, to])

  const loader = useCallback(
    async (signal: AbortSignal) => {
      if (query.error) {
        return {
          items: [] as Booking[],
          total: 0,
          totalPages: 0,
          page: 1,
          pageSize,
        }
      }

      return bookingsApi.list(query.params, signal)
    },
    [query, pageSize],
  )

  const bookings = useRequest(loader)
  const totalPages = bookings.data?.totalPages
  const reload = bookings.reload

  useEffect(() => {
    if (
      !bookings.loading &&
      totalPages !== undefined &&
      page > Math.max(1, totalPages)
    ) {
      setPage(Math.max(1, totalPages))
    }
  }, [page, totalPages, bookings.loading])

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        reload()
      }
    }, 60_000)

    return () => window.clearInterval(timer)
  }, [reload])

  function openEditor(booking?: Booking) {
    setViewing(null)
    setEditing(booking ?? null)
    setEditorOpen(true)
  }

  function closeEditor() {
    setEditing(null)
    setEditorOpen(false)
  }

  async function remove() {
    if (!deleting || busy) return

    setBusy(true)
    setDeleteError('')

    try {
      await bookingsApi.remove(deleting.id)
      notify('Бронирование удалено. Время освобождено.')
      setDeleting(null)
      reload()
    } catch (reason) {
      setDeleteError(getErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="app-page">
      <PageHeading
        title="Управление бронированиями"
        description="Расписание мероприятий и бронирование аудиторий"
        action={
          <Button
            variant="contained"
            startIcon={<AddRounded />}
            onClick={() => openEditor()}
          >
            Новое бронирование
          </Button>
        }
      />

      <Card>
        <Stack spacing={2.4} sx={{ p: { xs: 2, sm: 2.5 } }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'stretch', sm: 'center' }}
            spacing={1.5}
          >
            <ToggleButtonGroup
              value={mine ? 'mine' : 'all'}
              exclusive
              color="primary"
              size="small"
              onChange={(_, value: string | null) => {
                if (value) change({ mine: value === 'mine' })
              }}
            >
              <ToggleButton value="all" sx={{ px: 2 }}>
                Все бронирования
              </ToggleButton>

              <ToggleButton value="mine" sx={{ px: 2 }}>
                Мои бронирования
              </ToggleButton>
            </ToggleButtonGroup>

            <Button
              color="inherit"
              startIcon={<RestartAltRounded />}
              onClick={reset}
            >
              Сбросить фильтры
            </Button>
          </Stack>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: '1fr 1fr',
                lg: '1.6fr 1.1fr 0.9fr',
              },
              gap: 2,
            }}
          >
            <TextField
              fullWidth
              placeholder="Мероприятие, организатор, номер аудитории"
              value={filters.search}
              onChange={(event) => change({ search: event.target.value })}
              slotProps={{
                htmlInput: {
                  'aria-label': 'Поиск бронирований',
                },
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRounded fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
            />

            <Autocomplete
              options={rooms.data ?? []}
              value={filters.room}
              loading={rooms.loading}
              loadingText="Загрузка…"
              noOptionsText="Аудитории не найдены"
              getOptionLabel={(room) => `${room.code} — ${room.name}`}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              onChange={(_, value) => change({ room: value })}
              renderInput={(params) => (
                <TextField {...params} label="Аудитория" />
              )}
            />

            <TextField
              select
              label="Статус"
              value={status}
              SelectProps={{ displayEmpty: true }}
              slotProps={{ inputLabel: { shrink: true } }}
              onChange={(event) =>
                change({
                  status: event.target.value as BookingStatus | '',
                })
              }
            >
              <MenuItem value="">Все статусы</MenuItem>
              <MenuItem value="upcoming">Предстоит</MenuItem>
              <MenuItem value="active">Идёт сейчас</MenuItem>
              <MenuItem value="completed">Завершено</MenuItem>
            </TextField>
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: '1fr 1fr',
                md: '230px 230px',
              },
              gap: 2,
            }}
          >
            <TextField
              type="date"
              label="Дата от"
              value={from}
              slotProps={{ inputLabel: { shrink: true } }}
              onChange={(event) => change({ from: event.target.value })}
            />

            <TextField
              type="date"
              label="Дата до"
              value={to}
              slotProps={{ inputLabel: { shrink: true } }}
              onChange={(event) => change({ to: event.target.value })}
            />
          </Box>

          {rooms.error && (
            <ErrorState message={rooms.error} onRetry={rooms.reload} />
          )}

          {query.error && (
            <Alert severity="warning">{query.error}</Alert>
          )}

          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography variant="body2" color="text.secondary">
              Найдено бронирований: {bookings.data?.total ?? '—'}
            </Typography>

            <ActionButton
              label="Обновить данные"
              onClick={reload}
              disabled={bookings.loading}
            >
              <RefreshRounded fontSize="small" />
            </ActionButton>
          </Stack>
        </Stack>

        {bookings.loading && bookings.data && <LinearProgress />}

        {bookings.error ? (
          <Box sx={{ p: 2.5 }}>
            <ErrorState message={bookings.error} onRetry={reload} />
          </Box>
        ) : bookings.loading && !bookings.data ? (
          <LoadingState />
        ) : query.error ? null : bookings.data?.items.length ? (
          <BookingsTable
            bookings={bookings.data.items}
            onView={setViewing}
            onEdit={openEditor}
            onDelete={(booking) => {
              setDeleteError('')
              setDeleting(booking)
            }}
          />
        ) : (
          <EmptyState
            title="Бронирования не найдены"
            description="Измените параметры поиска или создайте новое бронирование."
            action={<Button onClick={reset}>Сбросить фильтры</Button>}
          />
        )}

        {!query.error && !bookings.error && (
          <Pagination
            page={page}
            total={bookings.data?.total ?? 0}
            onPageChange={setPage}
          />
        )}
      </Card>

      {editorOpen && (
        <BookingDialog
          {...(editing ? { booking: editing } : {})}
          {...(!editing && filters.room
            ? { initialRoom: filters.room }
            : {})}
          onClose={closeEditor}
          onSaved={() => {
            closeEditor()
            reload()
          }}
        />
      )}

      {viewing && (
        <BookingDetailsDialog
          booking={viewing}
          onClose={() => setViewing(null)}
          onEdit={openEditor}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="Удалить бронирование?"
        message={
          deleting
            ? `Мероприятие «${deleting.title}» в аудитории ${deleting.room.code} (${formatInterval(deleting.startAt, deleting.endAt)}) будет удалено.`
            : ''
        }
        busy={busy}
        error={deleteError}
        onClose={() => {
          setDeleting(null)
          setDeleteError('')
        }}
        onConfirm={() => void remove()}
      />
    </div>
  )
}
