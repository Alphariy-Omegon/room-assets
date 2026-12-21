import { TablePagination } from '@mui/material'
import { useSettings } from '@/context/SettingsContext'

interface Props {
  page: number
  total: number
  onPageChange: (page: number) => void
}

export function Pagination({
  page,
  total,
  onPageChange,
}: Props) {
  const { pageSize, setPageSize } = useSettings()

  const lastPage = Math.max(0, Math.ceil(total / pageSize) - 1)

  return (
    <TablePagination
      component="div"
      count={total}
      page={Math.min(Math.max(0, page - 1), lastPage)}
      rowsPerPage={pageSize}
      rowsPerPageOptions={[5, 10, 20, 50]}
      labelRowsPerPage="Строк на странице:"
      labelDisplayedRows={({ from, to, count }) =>
        `${from}–${to} из ${count}`
      }
      onPageChange={(_, value) => onPageChange(value + 1)}
      onRowsPerPageChange={(event) => {
        setPageSize(Number(event.target.value))
        onPageChange(1)
      }}
      sx={{
        borderTop: 1,
        borderColor: 'divider',
        '& .MuiTablePagination-toolbar': {
          minHeight: 64,
          flexWrap: 'wrap',
          justifyContent: 'flex-end',
          px: { xs: 1, sm: 2 },
        },
        '& .MuiTablePagination-spacer': {
          flex: '1 1 auto',
        },
      }}
    />
  )
}
