import { useCallback } from 'react'
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  Divider,
  Stack,
  Typography,
} from '@mui/material'
import Groups2Outlined from '@mui/icons-material/Groups2Outlined'
import EventAvailableOutlined from '@mui/icons-material/EventAvailableOutlined'
import { roomsApi } from '@/api'
import { useRequest } from '@/hooks/useRequest'
import { formatInterval } from '@/utils/date'
import {
  DialogHeading,
  ErrorState,
  LoadingState,
  StatusChip,
} from '@/components/Common'
import type { Room } from '@/types'

interface Props {
  room: Room
  onClose: () => void
  onBook: (room: Room) => void
}

export function RoomDetailsDialog({
  room,
  onClose,
  onBook,
}: Props) {
  const loader = useCallback(
    () => roomsApi.get(room.id),
    [room.id],
  )

  const { data, loading, error, reload } = useRequest(loader)

  return (
    <Dialog open maxWidth="sm" fullWidth onClose={onClose}>
      <DialogHeading onClose={onClose}>
        Аудитория {room.code}
      </DialogHeading>

      <DialogContent>
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : data ? (
          <Stack spacing={2.6}>
            <Box>
              <Typography variant="h5" sx={{ mb: 1.5 }}>
                {data.name}
              </Typography>

              <Stack
                direction="row"
                spacing={2}
                flexWrap="wrap"
                useFlexGap
                alignItems="center"
              >
                <StatusChip status={data.status} />

                <Stack direction="row" spacing={0.8} alignItems="center">
                  <Groups2Outlined color="action" fontSize="small" />
                  <Typography variant="body2">
                    Вместимость: {data.capacity} чел.
                  </Typography>
                </Stack>
              </Stack>
            </Box>

            {data.description && (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
              >
                {data.description}
              </Typography>
            )}

            <Divider />

            <Box>
              <Typography variant="subtitle1" sx={{ mb: 1.4 }}>
                Оборудование
              </Typography>

              <Stack
                direction="row"
                flexWrap="wrap"
                useFlexGap
                spacing={1}
              >
                {data.equipment.map((item) => (
                  <Chip
                    key={item.equipmentId}
                    label={`${item.label} ×${item.quantity}`}
                    size="small"
                    variant="outlined"
                  />
                ))}

                {!data.equipment.length && (
                  <Typography variant="body2" color="text.secondary">
                    Оборудование не указано.
                  </Typography>
                )}
              </Stack>
            </Box>

            <Divider />

            <Box>
              <Typography variant="subtitle1" sx={{ mb: 1.4 }}>
                Ближайшие бронирования
              </Typography>

              <Stack spacing={1}>
                {data.upcomingBookings.map((booking) => (
                  <Box
                    key={booking.id}
                    sx={{
                      bgcolor: 'action.hover',
                      borderRadius: 2,
                      p: 1.7,
                      borderLeft: 3,
                      borderColor: 'primary.main',
                    }}
                  >
                    <Typography variant="body2" fontWeight={600}>
                      {booking.title}
                    </Typography>

                    <Typography variant="caption" color="text.secondary">
                      {formatInterval(booking.startAt, booking.endAt)}
                    </Typography>
                  </Box>
                ))}

                {!data.upcomingBookings.length && (
                  <Typography variant="body2" color="text.secondary">
                    Предстоящих бронирований нет.
                  </Typography>
                )}
              </Stack>
            </Box>
          </Stack>
        ) : null}
      </DialogContent>

      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          Закрыть
        </Button>

        <Button
          variant="contained"
          startIcon={<EventAvailableOutlined />}
          disabled={!data || data.maintenance || loading || Boolean(error)}
          onClick={() => {
            if (data) onBook(data)
          }}
        >
          Забронировать
        </Button>
      </DialogActions>
    </Dialog>
  )
}
