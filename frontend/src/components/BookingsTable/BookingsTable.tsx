import {
  Avatar,
  Box,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined'
import EditOutlined from '@mui/icons-material/EditOutlined'
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded'
import { ActionButton, StatusChip } from '@/components/Common'
import { formatDate, formatTime } from '@/utils/date'
import { getInitials } from '@/utils/text'
import { useAuth } from '@/context/AuthContext'
import type { Booking } from '@/types'

interface Props {
  bookings: Booking[]
  onView: (booking: Booking) => void
  onEdit: (booking: Booking) => void
  onDelete: (booking: Booking) => void
}

export function BookingsTable({
  bookings,
  onView,
  onEdit,
  onDelete,
}: Props) {
  const { user } = useAuth()

  return (
    <TableContainer>
      <Table sx={{ minWidth: 1050 }}>
        <TableHead>
          <TableRow>
            <TableCell sx={{ minWidth: 185 }}>Мероприятие</TableCell>
            <TableCell sx={{ minWidth: 145 }}>Аудитория</TableCell>
            <TableCell>Дата</TableCell>
            <TableCell>Время</TableCell>
            <TableCell sx={{ minWidth: 160 }}>Организатор</TableCell>
            <TableCell>Статус</TableCell>
            <TableCell align="right">Действия</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {bookings.map((booking) => {
            const startDate = formatDate(booking.startAt)
            const endDate = formatDate(booking.endAt)
            const own = booking.userId === user?.id

            return (
              <TableRow hover key={booking.id}>
                <TableCell>
                  <Typography
                    variant="body2"
                    fontWeight={650}
                    sx={{ overflowWrap: 'anywhere' }}
                  >
                    {booking.title}
                  </Typography>

                  <Typography variant="caption" color="text.secondary">
                    Участников: {booking.participantsCount}
                  </Typography>
                </TableCell>

                <TableCell>
                  <Typography
                    variant="body2"
                    color="primary.main"
                    fontWeight={700}
                  >
                    {booking.room.code}
                  </Typography>

                  <Typography variant="caption" color="text.secondary">
                    {booking.room.name}
                  </Typography>
                </TableCell>

                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  <Typography variant="body2">{startDate}</Typography>

                  {startDate !== endDate && (
                    <Typography variant="caption" color="text.secondary">
                      до {endDate}
                    </Typography>
                  )}
                </TableCell>

                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  {formatTime(booking.startAt)}
                  {' – '}
                  {formatTime(booking.endAt)}
                </TableCell>

                <TableCell>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Avatar
                      sx={{
                        width: 30,
                        height: 30,
                        fontSize: 11,
                        fontWeight: 700,
                        bgcolor: 'action.selected',
                        color: 'primary.main',
                      }}
                    >
                      {getInitials(booking.organizer.name)}
                    </Avatar>

                    <Box>
                      <Typography variant="body2">
                        {booking.organizer.name}
                      </Typography>

                      {own && (
                        <Typography variant="caption" color="primary.main">
                          Вы
                        </Typography>
                      )}
                    </Box>
                  </Stack>
                </TableCell>

                <TableCell>
                  <StatusChip status={booking.status} />
                </TableCell>

                <TableCell align="right">
                  <Stack
                    direction="row"
                    spacing={0.4}
                    justifyContent="flex-end"
                  >
                    <ActionButton
                      label="Просмотр"
                      onClick={() => onView(booking)}
                    >
                      <VisibilityOutlined fontSize="small" />
                    </ActionButton>

                    {booking.canEdit && (
                      <ActionButton
                        label="Редактировать"
                        onClick={() => onEdit(booking)}
                      >
                        <EditOutlined fontSize="small" />
                      </ActionButton>
                    )}

                    {booking.canDelete && (
                      <ActionButton
                        label="Удалить"
                        color="error"
                        onClick={() => onDelete(booking)}
                      >
                        <DeleteOutlineRounded fontSize="small" />
                      </ActionButton>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
