import { useCallback } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  Divider,
  Stack,
  Typography,
} from '@mui/material'
import EditOutlined from '@mui/icons-material/EditOutlined'
import { bookingsApi } from '@/api'
import { useRequest } from '@/hooks/useRequest'
import { formatDateTime, getTimeZone } from '@/utils/date'
import {
  DialogHeading,
  ErrorState,
  LoadingState,
  StatusChip,
} from '@/components/Common'
import type { Booking } from '@/types'

interface Props {
  booking: Booking
  onClose: () => void
  onEdit: (booking: Booking) => void
}

function Detail({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>

      <Typography
        variant="body2"
        fontWeight={550}
        sx={{ mt: 0.35, overflowWrap: 'anywhere' }}
      >
        {value}
      </Typography>
    </Box>
  )
}

export function BookingDetailsDialog({
  booking,
  onClose,
  onEdit,
}: Props) {
  const loader = useCallback(
    () => bookingsApi.get(booking.id),
    [booking.id],
  )

  const { data, loading, error, reload } = useRequest(loader)

  return (
    <Dialog open fullWidth maxWidth="sm" onClose={onClose}>
      <DialogHeading onClose={onClose}>
        Информация о бронировании
      </DialogHeading>

      <DialogContent>
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : data ? (
          <Stack spacing={2.5}>
            <Box>
              <Typography
                variant="h5"
                sx={{ mb: 1.5, overflowWrap: 'anywhere' }}
              >
                {data.title}
              </Typography>

              <StatusChip status={data.status} />
            </Box>

            <Divider />

            <Detail
              label="Аудитория"
              value={`${data.room.code} — ${data.room.name}`}
            />

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                gap: 2.2,
              }}
            >
              <Detail
                label="Начало"
                value={formatDateTime(data.startAt)}
              />

              <Detail
                label="Окончание"
                value={formatDateTime(data.endAt)}
              />

              <Detail
                label="Организатор"
                value={data.organizer.name}
              />

              <Detail
                label="Количество участников"
                value={String(data.participantsCount)}
              />
            </Box>

            <Typography variant="caption" color="text.secondary">
              Часовой пояс: {getTimeZone()}
            </Typography>

            {data.comment && (
              <>
                <Divider />

                <Box>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>
                    Комментарий
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                      whiteSpace: 'pre-wrap',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {data.comment}
                  </Typography>
                </Box>
              </>
            )}

            <Divider />

            <Typography variant="caption" color="text.secondary">
              Создано: {formatDateTime(data.createdAt)}
              <br />
              Изменено: {formatDateTime(data.updatedAt)}
            </Typography>
          </Stack>
        ) : null}
      </DialogContent>

      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          Закрыть
        </Button>

        {data?.canEdit && (
          <Button
            variant="contained"
            startIcon={<EditOutlined />}
            onClick={() => onEdit(data)}
          >
            Редактировать
          </Button>
        )}
      </DialogActions>
    </Dialog>
  )
}
