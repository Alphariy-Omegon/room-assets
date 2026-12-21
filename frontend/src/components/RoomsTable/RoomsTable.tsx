import {
  Box,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material'
import Groups2Outlined from '@mui/icons-material/Groups2Outlined'
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined'
import EditOutlined from '@mui/icons-material/EditOutlined'
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded'
import EventAvailableOutlined from '@mui/icons-material/EventAvailableOutlined'
import { ActionButton, StatusChip } from '@/components/Common'
import { useAuth } from '@/context/AuthContext'
import type { Room, RoomEquipment } from '@/types'

interface Props {
  rooms: Room[]
  onView: (room: Room) => void
  onBook: (room: Room) => void
  onEdit: (room: Room) => void
  onDelete: (room: Room) => void
}

function equipmentLabel(item: RoomEquipment): string {
  return item.quantity > 1
    ? `${item.label} ×${item.quantity}`
    : item.label
}

export function RoomsTable({
  rooms,
  onView,
  onBook,
  onEdit,
  onDelete,
}: Props) {
  const { isAdmin } = useAuth()

  return (
    <TableContainer>
      <Table sx={{ minWidth: 940 }}>
        <TableHead>
          <TableRow>
            <TableCell sx={{ width: 95 }}>Номер</TableCell>
            <TableCell sx={{ minWidth: 190 }}>Название</TableCell>
            <TableCell sx={{ width: 140 }}>Вместимость</TableCell>
            <TableCell sx={{ minWidth: 220 }}>Оборудование</TableCell>
            <TableCell sx={{ width: 175 }}>Статус</TableCell>
            <TableCell align="right" sx={{ width: isAdmin ? 180 : 115 }}>
              Действия
            </TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {rooms.map((room) => (
            <TableRow hover key={room.id}>
              <TableCell>
                <Box
                  sx={{
                    display: 'inline-flex',
                    justifyContent: 'center',
                    minWidth: 52,
                    px: 1.2,
                    py: 0.65,
                    borderRadius: 1.6,
                    bgcolor: 'action.hover',
                    color: 'primary.main',
                    fontWeight: 700,
                    fontSize: 14,
                  }}
                >
                  {room.code}
                </Box>
              </TableCell>

              <TableCell>
                <Typography
                  component="button"
                  variant="body2"
                  onClick={() => onView(room)}
                  sx={{
                    fontWeight: 650,
                    textAlign: 'left',
                    border: 0,
                    bgcolor: 'transparent',
                    color: 'text.primary',
                    p: 0,
                    cursor: 'pointer',
                    '&:hover': { color: 'primary.main' },
                  }}
                >
                  {room.name}
                </Typography>
              </TableCell>

              <TableCell>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Groups2Outlined color="action" fontSize="small" />
                  <Typography variant="body2" fontWeight={550}>
                    {room.capacity}
                  </Typography>
                </Stack>
              </TableCell>

              <TableCell>
                <Stack
                  direction="row"
                  flexWrap="wrap"
                  useFlexGap
                  spacing={0.65}
                >
                  {room.equipment.slice(0, 3).map((item) => (
                    <Chip
                      key={item.equipmentId}
                      label={equipmentLabel(item)}
                      size="small"
                      sx={{ bgcolor: 'action.hover' }}
                    />
                  ))}

                  {room.equipment.length > 3 && (
                    <Tooltip
                      title={room.equipment
                        .slice(3)
                        .map(equipmentLabel)
                        .join(', ')}
                    >
                      <Chip
                        size="small"
                        label={`+${room.equipment.length - 3}`}
                        variant="outlined"
                      />
                    </Tooltip>
                  )}

                  {!room.equipment.length && (
                    <Typography variant="body2" color="text.secondary">
                      Нет оборудования
                    </Typography>
                  )}
                </Stack>
              </TableCell>

              <TableCell>
                <StatusChip status={room.status} />
              </TableCell>

              <TableCell align="right">
                <Stack
                  direction="row"
                  justifyContent="flex-end"
                  alignItems="center"
                  spacing={0.4}
                >
                  <ActionButton
                    label="Просмотреть аудиторию"
                    onClick={() => onView(room)}
                  >
                    <VisibilityOutlined fontSize="small" />
                  </ActionButton>

                  <ActionButton
                    color="primary"
                    label={
                      room.maintenance
                        ? 'Аудитория на обслуживании'
                        : 'Забронировать'
                    }
                    disabled={room.maintenance}
                    onClick={() => onBook(room)}
                  >
                    <EventAvailableOutlined fontSize="small" />
                  </ActionButton>

                  {isAdmin && (
                    <>
                      <ActionButton
                        label="Редактировать"
                        onClick={() => onEdit(room)}
                      >
                        <EditOutlined fontSize="small" />
                      </ActionButton>

                      <ActionButton
                        label="Удалить"
                        color="error"
                        onClick={() => onDelete(room)}
                      >
                        <DeleteOutlineRounded fontSize="small" />
                      </ActionButton>
                    </>
                  )}
                </Stack>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
