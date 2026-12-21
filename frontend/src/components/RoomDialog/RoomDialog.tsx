import { useCallback, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  Divider,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material'
import AddRounded from '@mui/icons-material/AddRounded'
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded'
import { equipmentApi, getErrorMessage, roomsApi } from '@/api'
import { useRequest } from '@/hooks/useRequest'
import { useNotify } from '@/context/NotificationContext'
import {
  ActionButton,
  DialogHeading,
  ErrorState,
  LoadingState,
} from '@/components/Common'
import type { Room, RoomInput } from '@/types'

interface Props {
  room: Room | null
  onClose: () => void
  onSaved: () => void
}

interface EquipmentRow {
  rowId: number
  equipmentId: string
  quantity: string
}

export function RoomDialog({ room, onClose, onSaved }: Props) {
  const notify = useNotify()

  const loader = useCallback(
    (signal: AbortSignal) => equipmentApi.list(signal),
    [],
  )

  const equipment = useRequest(loader)

  const [code, setCode] = useState(room?.code ?? '')
  const [name, setName] = useState(room?.name ?? '')
  const [capacity, setCapacity] = useState(
    room ? String(room.capacity) : '',
  )

  const [description, setDescription] = useState(
    room?.description ?? '',
  )

  const [maintenance, setMaintenance] = useState(
    room?.maintenance ?? false,
  )

  const [rows, setRows] = useState<EquipmentRow[]>(
    () =>
      room?.equipment.map((item, index) => ({
        rowId: index,
        equipmentId: item.equipmentId,
        quantity: String(item.quantity),
      })) ?? [],
  )

  const nextId = useRef(rows.length)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function updateRow(
    rowId: number,
    patch: Partial<EquipmentRow>,
  ) {
    setRows((current) =>
      current.map((row) =>
        row.rowId === rowId ? { ...row, ...patch } : row,
      ),
    )
  }

  function addRow() {
    const rowId = nextId.current++

    setRows((current) => [
      ...current,
      { rowId, equipmentId: '', quantity: '1' },
    ])
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (busy) return

    setError('')

    if (!code.trim() || !name.trim()) {
      setError('Заполните номер и название аудитории.')
      return
    }

    if (!Number.isInteger(Number(capacity)) || Number(capacity) < 1) {
      setError('Вместимость должна быть положительным целым числом.')
      return
    }

    if (
      rows.some(
        (row) =>
          !row.equipmentId ||
          !Number.isInteger(Number(row.quantity)) ||
          Number(row.quantity) < 1,
      )
    ) {
      setError('Укажите вид и количество каждой позиции оборудования.')
      return
    }

    if (new Set(rows.map((row) => row.equipmentId)).size !== rows.length) {
      setError('Оборудование не должно повторяться.')
      return
    }

    const payload: RoomInput = {
      code: code.trim(),
      name: name.trim(),
      capacity: Number(capacity),
      description: description.trim(),
      maintenance,
      equipment: rows.map((row) => ({
        equipmentId: row.equipmentId,
        quantity: Number(row.quantity),
      })),
    }

    setBusy(true)

    try {
      if (room) {
        await roomsApi.update(room.id, payload)
        notify('Аудитория успешно изменена.')
      } else {
        await roomsApi.create(payload)
        notify('Новая аудитория добавлена.')
      }

      onSaved()
    } catch (reason) {
      setError(getErrorMessage(reason))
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
          {room ? 'Редактирование аудитории' : 'Новая аудитория'}
        </DialogHeading>

        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 2,
              }}
            >
              <TextField
                label="Номер аудитории"
                required
                value={code}
                disabled={busy}
                onChange={(event) => setCode(event.target.value)}
              />

              <TextField
                label="Вместимость"
                type="number"
                required
                value={capacity}
                disabled={busy}
                slotProps={{ htmlInput: { min: 1, step: 1 } }}
                onChange={(event) => setCapacity(event.target.value)}
              />
            </Box>

            <TextField
              label="Название аудитории"
              required
              fullWidth
              value={name}
              disabled={busy}
              onChange={(event) => setName(event.target.value)}
            />

            <TextField
              label="Описание"
              multiline
              minRows={3}
              value={description}
              disabled={busy}
              onChange={(event) => setDescription(event.target.value)}
            />

            <Box>
              <FormControlLabel
                control={
                  <Switch
                    checked={maintenance}
                    disabled={busy}
                    onChange={(_, checked) => setMaintenance(checked)}
                  />
                }
                label="На обслуживании"
              />

              <Typography variant="body2" color="text.secondary">
                Во время обслуживания аудитория недоступна для бронирования.
              </Typography>
            </Box>

            <Divider />

            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
            >
              <Typography variant="subtitle1">Оборудование</Typography>

              <Button
                size="small"
                startIcon={<AddRounded />}
                onClick={addRow}
                disabled={
                  busy ||
                  equipment.loading ||
                  !equipment.data ||
                  rows.length >= equipment.data.length
                }
              >
                Добавить
              </Button>
            </Stack>

            {equipment.loading ? (
              <LoadingState />
            ) : equipment.error ? (
              <ErrorState
                message={equipment.error}
                onRetry={equipment.reload}
              />
            ) : (
              <Stack spacing={1.8}>
                {rows.map((row) => (
                  <Box
                    key={row.rowId}
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(0, 1fr) 95px 34px',
                      gap: 1.2,
                      alignItems: 'center',
                    }}
                  >
                    <TextField
                      select
                      required
                      disabled={busy}
                      label="Оборудование"
                      value={row.equipmentId}
                      onChange={(event) =>
                        updateRow(row.rowId, {
                          equipmentId: event.target.value,
                        })
                      }
                    >
                      {(equipment.data ?? []).map((item) => (
                        <MenuItem
                          key={item.id}
                          value={item.id}
                          disabled={rows.some(
                            (other) =>
                              other.rowId !== row.rowId &&
                              other.equipmentId === item.id,
                          )}
                        >
                          {item.label}
                        </MenuItem>
                      ))}
                    </TextField>

                    <TextField
                      required
                      type="number"
                      disabled={busy}
                      label="Кол-во"
                      value={row.quantity}
                      slotProps={{ htmlInput: { min: 1, step: 1 } }}
                      onChange={(event) =>
                        updateRow(row.rowId, {
                          quantity: event.target.value,
                        })
                      }
                    />

                    <ActionButton
                      label="Убрать оборудование"
                      color="error"
                      disabled={busy}
                      onClick={() =>
                        setRows((current) =>
                          current.filter(
                            (item) => item.rowId !== row.rowId,
                          ),
                        )
                      }
                    >
                      <DeleteOutlineRounded fontSize="small" />
                    </ActionButton>
                  </Box>
                ))}

                {!rows.length && (
                  <Typography variant="body2" color="text.secondary">
                    Оборудование пока не добавлено.
                  </Typography>
                )}
              </Stack>
            )}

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
            disabled={equipment.loading || Boolean(equipment.error)}
          >
            {room ? 'Сохранить' : 'Создать аудиторию'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
