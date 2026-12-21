import {
  Box,
  Card,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import DomainRounded from '@mui/icons-material/DomainRounded'
import CheckCircleOutlineRounded from '@mui/icons-material/CheckCircleOutlineRounded'
import EventAvailableRounded from '@mui/icons-material/EventAvailableRounded'
import BuildOutlined from '@mui/icons-material/BuildOutlined'
import type { RoomStats } from '@/types'

interface Props {
  data: RoomStats | null
  loading: boolean
}

const items = [
  {
    key: 'total',
    label: 'Всего аудиторий',
    color: '#2563EB',
    icon: DomainRounded,
  },
  {
    key: 'available',
    label: 'Доступно',
    color: '#16A34A',
    icon: CheckCircleOutlineRounded,
  },
  {
    key: 'booked',
    label: 'Забронировано',
    color: '#D97706',
    icon: EventAvailableRounded,
  },
  {
    key: 'maintenance',
    label: 'На обслуживании',
    color: '#64748B',
    icon: BuildOutlined,
  },
] as const

export function RoomStatistics({ data, loading }: Props) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'repeat(2, minmax(0, 1fr))',
          md: 'repeat(4, minmax(0, 1fr))',
        },
        gap: { xs: 1.5, md: 2.5 },
      }}
    >
      {items.map(({ key, label, color, icon: Icon }) => (
        <Card
          key={key}
          sx={{
            p: { xs: 2, sm: 2.6 },
            transition: 'box-shadow 180ms, transform 180ms',
            '&:hover': {
              transform: 'translateY(-2px)',
              boxShadow: '0 7px 22px rgba(15,23,42,0.07)',
            },
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={1}
          >
            <Box>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  fontWeight: 550,
                  fontSize: { xs: 12, sm: 14 },
                }}
              >
                {label}
              </Typography>

              {loading && !data ? (
                <Skeleton width={55} height={46} />
              ) : (
                <Typography
                  sx={{
                    fontSize: { xs: 28, sm: 34 },
                    fontWeight: 750,
                    letterSpacing: '-1px',
                    lineHeight: 1.3,
                    mt: 0.6,
                  }}
                >
                  {data?.[key] ?? '—'}
                </Typography>
              )}
            </Box>

            <Box
              sx={{
                width: { xs: 36, sm: 50 },
                height: { xs: 36, sm: 50 },
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
                borderRadius: 3,
                color,
                bgcolor: alpha(color, 0.11),
              }}
            >
              <Icon sx={{ fontSize: { xs: 22, sm: 27 } }} />
            </Box>
          </Stack>
        </Card>
      ))}
    </Box>
  )
}
