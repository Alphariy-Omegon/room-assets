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
  Collapse,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import AddRounded from '@mui/icons-material/AddRounded'
import SearchRounded from '@mui/icons-material/SearchRounded'
import TuneRounded from '@mui/icons-material/TuneRounded'
import RestartAltRounded from '@mui/icons-material/RestartAltRounded'
import RefreshRounded from '@mui/icons-material/RefreshRounded'
import { equipmentApi, getErrorMessage, roomsApi } from '@/api'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { useNotify } from '@/context/NotificationContext'
import { useDebounce } from '@/hooks/useDebounce'
import { useRequest } from '@/hooks/useRequest'
import { toUtcIso } from '@/utils/date'
import {
  ActionButton,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeading,
} from '@/components/Common'
import { RoomStatistics } from '@/components/RoomStatistics'
import { RoomsTable } from '@/components/RoomsTable'
import { Pagination } from '@/components/Pagination'
import { RoomDetailsDialog } from '@/components/RoomDetailsDialog'
import { RoomDialog } from '@/components/RoomDialog'
import { BookingDialog } from '@/components/BookingDialog'
import type {
  Equipment,
  Room,
  RoomQuery,
  RoomStatus,
} from '@/types'

interface Filters {
  search: string
  status: RoomStatus | ''
  min: string
  max: string
  equipment: Equipment[]
  start: string
  end: string
}

function emptyFilters(): Filters {
  return {
    search: '',
    status: '',
    min: '',
    max: '',
    equipment: [],
    start: '',
    end: '',
  }
}

export function Catalog() {
  const { isAdmin } = useAuth()
  const { pageSize } = useSettings()
  const notify = useNotify()

  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<Filters>(emptyFilters)
  const [expanded, setExpanded] = useState(false)

  const [viewing, setViewing] = useState<Room | null>(null)
  const [editing, setEditing] = useState<Room | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [deleting, setDeleting] = useState<Room | null>(null)
  const [bookingRoom, setBookingRoom] = useState<Room | null>(null)

  const [deleteError, setDeleteError] = useState('')
  const [deletingBusy, setDeletingBusy] = useState(false)

  const search = useDebounce(filters.search.trim())

  const statsLoader = useCallback(
    (signal: AbortSignal) => roomsApi.stats(signal),
    [],
  )

  const equipmentLoader = useCallback(
    (signal: AbortSignal) => equipmentApi.list(signal),
    [],
  )

  const stats = useRequest(statsLoader)
  const equipment = useRequest(equipmentLoader)

  function change(patch: Partial<Filters>) {
    setFilters((current) => ({ ...current, ...patch }))
    setPage(1)
  }

  function reset() {
    setFilters(emptyFilters())
    setPage(1)
  }

  const equipmentIds = filters.equipment
    .map((item) => item.id)
    .join(',')

  const { status, min, max, start, end } = filters

  const query = useMemo(() => {
    const params: RoomQuery = { page, pageSize }

    if (search) params.q = search
    if (status) params.status = status
    if (equipmentIds) params.equipment = equipmentIds

    if (min) params.capacityMin = Number(min)
    if (max) params.capacityMax = Number(max)

    if (
      (min && (!Number.isInteger(Number(min)) || Number(min) < 1)) ||
      (max && (!Number.isInteger(Number(max)) || Number(max) < 1))
    ) {
      return {
        params,
        error: 'Вместимость должна быть положительным целым числом.',
      }
    }

    if (min && max && Number(min) > Number(max)) {
      return {
        params,
        error: 'Минимальная вместимость превышает максимальную.',
      }
    }

    if (Boolean(start) !== Boolean(end)) {
      return {
        params,
        error: 'Для поиска свободных аудиторий укажите начало и окончание.',
      }
    }

    if (start && end) {
      try {
        params.startAt = toUtcIso(start)
        params.endAt = toUtcIso(end)

        if (Date.parse(params.startAt) >= Date.parse(params.endAt)) {
          return {
            params,
            error: 'Окончание интервала должно быть позже начала.',
          }
        }
      } catch (reason) {
        return { params, error: getErrorMessage(reason) }
      }
    }

    return { params, error: '' }
  }, [
    page,
    pageSize,
    search,
    status,
    min,
    max,
    equipmentIds,
    start,
    end,
  ])

  const roomsLoader = useCallback(
    async (signal: AbortSignal) => {
      if (query.error) {
        return {
          items: [] as Room[],
          total: 0,
          totalPages: 0,
          page: 1,
          pageSize,
        }
      }

      return roomsApi.list(query.params, signal)
    },
    [query, pageSize],
  )

  const rooms = useRequest(roomsLoader)
  const totalPages = rooms.data?.totalPages

  useEffect(() => {
    if (
      !rooms.loading &&
      totalPages !== undefined &&
      page > Math.max(1, totalPages)
    ) {
      setPage(Math.max(1, totalPages))
    }
  }, [totalPages, page, rooms.loading])

  const reloadRooms = rooms.reload
  const reloadStats = stats.reload

  const refresh = useCallback(() => {
    reloadRooms()
    reloadStats()
  }, [reloadRooms, reloadStats])

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refresh()
      }
    }, 60_000)

    return () => window.clearInterval(timer)
  }, [refresh])

  function openEditor(room?: Room) {
    setEditing(room ?? null)
    setEditorOpen(true)
  }

  function closeEditor() {
    setEditorOpen(false)
    setEditing(null)
  }

  function openBooking(room: Room) {
    setViewing(null)
    setBookingRoom(room)
  }

  async function deleteRoom() {
    if (!deleting || deletingBusy) return

    setDeletingBusy(true)
    setDeleteError('')

    try {
      await roomsApi.remove(deleting.id)
      notify('Аудитория удалена.')
      setDeleting(null)
      refresh()
    } catch (reason) {
      setDeleteError(getErrorMessage(reason))
    } finally {
      setDeletingBusy(false)
    }
  }

  const advancedCount = [
    Boolean(min),
    Boolean(max),
    Boolean(equipmentIds),
    Boolean(start || end),
  ].filter(Boolean).length

  return (
    <div className="app-page">
      <PageHeading
        title="Каталог аудиторий"
        description="Управление аудиториями и их оснащением"
        action={
          isAdmin ? (
            <Button
              variant="contained"
              startIcon={<AddRounded />}
              onClick={() => openEditor()}
            >
              Добавить аудиторию
            </Button>
          ) : undefined
        }
      />

      <RoomStatistics data={stats.data} loading={stats.loading} />

      {stats.error && (
        <ErrorState message={stats.error} onRetry={stats.reload} />
      )}

      <Card>
        <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
          <Stack spacing={2.3}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: '1fr 1fr',
                  md: 'minmax(240px, 1fr) 210px auto auto',
                },
                gap: 1.5,
                alignItems: 'center',
              }}
            >
              <TextField
                fullWidth
                placeholder="Поиск по номеру или названию"
                value={filters.search}
                onChange={(event) => change({ search: event.target.value })}
                slotProps={{
                  htmlInput: {
                    'aria-label': 'Поиск аудиторий',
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

              <TextField
                select
                label="Статус"
                value={status}
                slotProps={{ inputLabel: { shrink: true } }}
                onChange={(event) =>
                  change({
                    status: event.target.value as RoomStatus | '',
                  })
                }
                SelectProps={{ displayEmpty: true }}
              >
                <MenuItem value="">Все статусы</MenuItem>
                <MenuItem value="available">Доступна</MenuItem>
                <MenuItem value="booked">Забронирована</MenuItem>
                <MenuItem value="maintenance">На обслуживании</MenuItem>
              </TextField>

              <Button
                variant={expanded || advancedCount ? 'contained' : 'outlined'}
                color={expanded || advancedCount ? 'primary' : 'inherit'}
                startIcon={<TuneRounded />}
                onClick={() => setExpanded(!expanded)}
                aria-expanded={expanded}
              >
                Фильтры{advancedCount ? ` (${advancedCount})` : ''}
              </Button>

              <Button
                color="inherit"
                startIcon={<RestartAltRounded />}
                onClick={reset}
              >
                Сбросить
              </Button>
            </Box>

            <Collapse in={expanded}>
              <Stack spacing={2.3} sx={{ pt: 0.7 }}>
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                      xs: '1fr',
                      sm: '1fr 1fr',
                      md: '1fr 1fr 2fr',
                    },
                    gap: 2,
                  }}
                >
                  <TextField
                    type="number"
                    label="Вместимость от"
                    value={min}
                    slotProps={{ htmlInput: { min: 1, step: 1 } }}
                    onChange={(event) => change({ min: event.target.value })}
                  />

                  <TextField
                    type="number"
                    label="Вместимость до"
                    value={max}
                    slotProps={{ htmlInput: { min: 1, step: 1 } }}
                    onChange={(event) => change({ max: event.target.value })}
                  />

                  <Autocomplete
                    multiple
                    limitTags={2}
                    options={equipment.data ?? []}
                    value={filters.equipment}
                    loading={equipment.loading}
                    loadingText="Загрузка…"
                    noOptionsText="Оборудование не найдено"
                    getOptionLabel={(item) => item.label}
                    isOptionEqualToValue={(a, b) => a.id === b.id}
                    onChange={(_, value) => change({ equipment: value })}
                    renderInput={(params) => (
                      <TextField {...params} label="Оборудование" />
                    )}
                  />
                </Box>

                {equipment.error && (
                  <ErrorState
                    message={equipment.error}
                    onRetry={equipment.reload}
                  />
                )}

                <Typography variant="subtitle2">
                  Свободна в выбранный период
                </Typography>

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                    gap: 2,
                  }}
                >
                  <TextField
                    type="datetime-local"
                    label="Начало"
                    value={start}
                    slotProps={{ inputLabel: { shrink: true } }}
                    onChange={(event) =>
                      change({ start: event.target.value })
                    }
                  />

                  <TextField
                    type="datetime-local"
                    label="Окончание"
                    value={end}
                    slotProps={{ inputLabel: { shrink: true } }}
                    onChange={(event) => change({ end: event.target.value })}
                  />
                </Box>

                <Typography variant="caption" color="text.secondary">
                  Статус в таблице показывает занятость сейчас.
                  Выбранный период используется для поиска свободных аудиторий.
                </Typography>
              </Stack>
            </Collapse>
          </Stack>
        </Box>

        {query.error && (
          <Box sx={{ px: 2.5, pb: 2 }}>
            <Alert severity="warning">{query.error}</Alert>
          </Box>
        )}

        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ px: 2.5, pb: 1.5 }}
        >
          <Typography variant="body2" color="text.secondary">
            Найдено аудиторий: {rooms.data?.total ?? '—'}
          </Typography>

          <ActionButton
            label="Обновить данные"
            onClick={refresh}
            disabled={rooms.loading}
          >
            <RefreshRounded fontSize="small" />
          </ActionButton>
        </Stack>

        {rooms.loading && rooms.data && <LinearProgress />}

        {rooms.error ? (
          <Box sx={{ p: 2.5 }}>
            <ErrorState message={rooms.error} onRetry={rooms.reload} />
          </Box>
        ) : rooms.loading && !rooms.data ? (
          <LoadingState />
        ) : query.error ? null : rooms.data?.items.length ? (
          <RoomsTable
            rooms={rooms.data.items}
            onView={setViewing}
            onBook={openBooking}
            onEdit={openEditor}
            onDelete={(room) => {
              setDeleteError('')
              setDeleting(room)
            }}
          />
        ) : (
          <EmptyState
            action={<Button onClick={reset}>Сбросить фильтры</Button>}
          />
        )}

        {!query.error && !rooms.error && (
          <Pagination
            page={page}
            total={rooms.data?.total ?? 0}
            onPageChange={setPage}
          />
        )}
      </Card>

      {viewing && (
        <RoomDetailsDialog
          room={viewing}
          onClose={() => setViewing(null)}
          onBook={openBooking}
        />
      )}

      {editorOpen && isAdmin && (
        <RoomDialog
          room={editing}
          onClose={closeEditor}
          onSaved={() => {
            closeEditor()
            refresh()
          }}
        />
      )}

      {bookingRoom && (
        <BookingDialog
          initialRoom={bookingRoom}
          initialStart={start}
          initialEnd={end}
          onClose={() => setBookingRoom(null)}
          onSaved={() => {
            setBookingRoom(null)
            refresh()
          }}
        />
      )}

      {isAdmin && (
        <ConfirmDialog
          open={deleting !== null}
          title="Удалить аудиторию?"
          message={`Аудитория ${deleting?.code ?? ''} «${deleting?.name ?? ''}» будет удалена. Это действие нельзя отменить.`}
          busy={deletingBusy}
          error={deleteError}
          onClose={() => {
            setDeleting(null)
            setDeleteError('')
          }}
          onConfirm={() => void deleteRoom()}
        />
      )}
    </div>
  )
}
