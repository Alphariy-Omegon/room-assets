import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  Dialog,
  DialogActions,
  DialogContent,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import AddRounded from '@mui/icons-material/AddRounded'
import EditOutlined from '@mui/icons-material/EditOutlined'
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded'
import DevicesOutlined from '@mui/icons-material/DevicesOutlined'
import { equipmentApi, getErrorMessage } from '@/api'
import { useRequest } from '@/hooks/useRequest'
import { useNotify } from '@/context/NotificationContext'
import type { Equipment } from '@/types'
import {
  ActionButton,
  ConfirmDialog,
  DialogHeading,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/Common'

export function EquipmentManager() {
  const notify = useNotify()

  const loader = useCallback(
    (signal: AbortSignal) => equipmentApi.list(signal),
    [],
  )

  const { data, error, loading, reload } = useRequest(loader)

  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<Equipment | null>(null)
  const [deleting, setDeleting] = useState<Equipment | null>(null)
  const [label, setLabel] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  function openEditor(item?: Equipment) {
    setEditing(item ?? null)
    setLabel(item?.label ?? '')
    setFormError('')
    setEditorOpen(true)
  }

  function closeEditor() {
    if (busy) return

    setEditorOpen(false)
    setEditing(null)
    setFormError('')
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (busy) return

    const value = label.trim()

    if (!value) {
      setFormError('Введите название оборудования.')
      return
    }

    if (
      data?.some(
        (item) =>
          item.id !== editing?.id &&
          item.label.toLowerCase() === value.toLowerCase(),
      )
    ) {
      setFormError('Такой вид оборудования уже существует.')
      return
    }

    setBusy(true)
    setFormError('')

    try {
      if (editing) {
        await equipmentApi.update(editing.id, value)
        notify('Название оборудования изменено.')
      } else {
        await equipmentApi.create(value)
        notify('Оборудование добавлено.')
      }

      setEditorOpen(false)
      setEditing(null)
      reload()
    } catch (reason) {
      setFormError(getErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!deleting || busy) return

    setBusy(true)
    setFormError('')

    try {
      await equipmentApi.remove(deleting.id)
      notify('Оборудование удалено.')
      setDeleting(null)
      reload()
    } catch (reason) {
      setFormError(getErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Card>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'stretch', sm: 'center' }}
          spacing={2}
          sx={{ p: 3 }}
        >
          <Box>
            <Stack direction="row" spacing={1.2} alignItems="center">
              <DevicesOutlined color="primary" />

              <Typography variant="h6">
                Справочник оборудования
              </Typography>
            </Stack>

            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 1 }}
            >
              Виды оборудования, доступные при оснащении аудиторий.
            </Typography>
          </Box>

          <Button
            variant="contained"
            startIcon={<AddRounded />}
            onClick={() => openEditor()}
          >
            Добавить оборудование
          </Button>
        </Stack>

        {error ? (
          <Box sx={{ px: 3, pb: 3 }}>
            <ErrorState message={error} onRetry={reload} />
          </Box>
        ) : loading ? (
          <LoadingState />
        ) : !data?.length ? (
          <EmptyState
            title="Справочник пока пуст"
            description="Добавьте первый вид оборудования."
          />
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Название</TableCell>
                  <TableCell align="center">
                    Используется в аудиториях
                  </TableCell>
                  <TableCell align="right">Действия</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {data.map((item) => (
                  <TableRow hover key={item.id}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {item.label}
                      </Typography>
                    </TableCell>

                    <TableCell align="center">
                      {item.roomsCount}
                    </TableCell>

                    <TableCell align="right">
                      <Stack
                        direction="row"
                        spacing={0.7}
                        justifyContent="flex-end"
                      >
                        <ActionButton
                          label="Изменить название"
                          onClick={() => openEditor(item)}
                        >
                          <EditOutlined fontSize="small" />
                        </ActionButton>

                        <ActionButton
                          label={
                            item.roomsCount > 0
                              ? 'Сначала удалите оборудование из аудиторий'
                              : 'Удалить'
                          }
                          color="error"
                          disabled={item.roomsCount > 0}
                          onClick={() => {
                            setFormError('')
                            setDeleting(item)
                          }}
                        >
                          <DeleteOutlineRounded fontSize="small" />
                        </ActionButton>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      <Dialog
        open={editorOpen}
        onClose={closeEditor}
        maxWidth="xs"
        fullWidth
      >
        <form onSubmit={save}>
          <DialogHeading onClose={closeEditor} disabled={busy}>
            {editing ? 'Изменить оборудование' : 'Новое оборудование'}
          </DialogHeading>

          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              {formError && (
                <Alert severity="error">{formError}</Alert>
              )}

              <TextField
                autoFocus
                required
                fullWidth
                label="Название оборудования"
                value={label}
                disabled={busy}
                onChange={(event) => setLabel(event.target.value)}
                placeholder="Например, проектор"
              />
            </Stack>
          </DialogContent>

          <DialogActions>
            <Button
              color="inherit"
              disabled={busy}
              onClick={closeEditor}
            >
              Отмена
            </Button>

            <Button
              type="submit"
              variant="contained"
              loading={busy}
            >
              Сохранить
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title="Удалить оборудование?"
        message={`Вид оборудования «${deleting?.label ?? ''}» будет удалён из справочника.`}
        busy={busy}
        error={formError}
        onClose={() => {
          setDeleting(null)
          setFormError('')
        }}
        onConfirm={() => void remove()}
      />
    </>
  )
}
