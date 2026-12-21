import { createTheme } from '@mui/material/styles'
import { ruRU } from '@mui/material/locale'
import type { ThemeMode } from '@/utils/storage'

export function createAppTheme(mode: ThemeMode) {
  const dark = mode === 'dark'

  const border = dark ? '#2B3850' : '#E3E9F2'
  const primary = dark ? '#83ADFF' : '#2563EB'

  return createTheme(
    {
      palette: {
        mode,
        primary: {
          main: primary,
          dark: dark ? '#6798F5' : '#1D4ED8',
          contrastText: dark ? '#0D1931' : '#FFFFFF',
        },
        secondary: {
          main: '#64748B',
        },
        success: {
          main: dark ? '#4ADE80' : '#16A34A',
        },
        warning: {
          main: dark ? '#FBBF24' : '#D97706',
        },
        error: {
          main: dark ? '#F87171' : '#DC2626',
        },
        background: {
          default: dark ? '#0D1525' : '#F6F8FC',
          paper: dark ? '#162135' : '#FFFFFF',
        },
        text: {
          primary: dark ? '#E8EEF8' : '#172033',
          secondary: dark ? '#A4B2C8' : '#64748B',
        },
        divider: border,
      },

      shape: {
        borderRadius: 10,
      },

      typography: {
        fontFamily:
          '"Segoe UI", Inter, Roboto, Arial, sans-serif',
        h4: {
          fontWeight: 750,
          fontSize: '1.7rem',
          letterSpacing: '-0.045em',
          lineHeight: 1.3,
        },
        h5: {
          fontWeight: 700,
          fontSize: '1.35rem',
          letterSpacing: '-0.03em',
        },
        h6: {
          fontWeight: 700,
          fontSize: '1.06rem',
          letterSpacing: '-0.02em',
        },
        subtitle1: {
          fontWeight: 600,
        },
        subtitle2: {
          fontWeight: 600,
        },
        body1: {
          fontSize: '0.95rem',
        },
        body2: {
          fontSize: '0.875rem',
        },
        button: {
          textTransform: 'none',
          fontWeight: 600,
          letterSpacing: '0',
        },
      },

      components: {
        MuiCssBaseline: {
          styleOverrides: {
            body: {
              margin: 0,
              minWidth: 320,
              fontVariantNumeric: 'tabular-nums',
            },
          },
        },

        MuiButton: {
          defaultProps: {
            disableElevation: true,
          },
          styleOverrides: {
            root: {
              minHeight: 40,
              paddingLeft: 18,
              paddingRight: 18,
              borderRadius: 9,
            },
            sizeSmall: {
              minHeight: 34,
              paddingLeft: 12,
              paddingRight: 12,
            },
            outlined: {
              borderColor: border,
            },
          },
        },

        MuiPaper: {
          defaultProps: {
            elevation: 0,
          },
          styleOverrides: {
            root: {
              backgroundImage: 'none',
            },
          },
        },

        MuiCard: {
          styleOverrides: {
            root: {
              border: `1px solid ${border}`,
              borderRadius: 15,
              boxShadow: dark
                ? '0 4px 16px rgba(0,0,0,0.08)'
                : '0 3px 12px rgba(15,23,42,0.025)',
            },
          },
        },

        MuiTextField: {
          defaultProps: {
            size: 'small',
          },
        },

        MuiOutlinedInput: {
          styleOverrides: {
            root: {
              borderRadius: 9,
              fontSize: '0.9rem',
            },
            notchedOutline: {
              borderColor: dark ? '#3A4962' : '#D9E1EC',
            },
          },
        },

        MuiTableCell: {
          styleOverrides: {
            root: {
              borderBottom: `1px solid ${border}`,
              padding: '16px',
              fontSize: '0.875rem',
            },
            head: {
              backgroundColor: dark ? '#1C2A40' : '#F8FAFD',
              color: dark ? '#B7C5D9' : '#53647B',
              fontWeight: 650,
              fontSize: '0.8rem',
              whiteSpace: 'nowrap',
            },
          },
        },

        MuiTableRow: {
          styleOverrides: {
            root: {
              '&:last-child td': {
                borderBottom: 0,
              },
            },
          },
        },

        MuiChip: {
          styleOverrides: {
            root: {
              fontWeight: 550,
              borderRadius: 7,
            },
            sizeSmall: {
              fontSize: '0.775rem',
              height: 25,
            },
          },
        },

        MuiDialog: {
          styleOverrides: {
            paper: {
              borderRadius: 18,
              border: `1px solid ${border}`,
            },
          },
        },

        MuiDialogTitle: {
          styleOverrides: {
            root: {
              fontWeight: 700,
              padding: '22px 24px 18px',
            },
          },
        },

        MuiDialogActions: {
          styleOverrides: {
            root: {
              padding: '16px 24px 22px',
              gap: 6,
            },
          },
        },

        MuiTooltip: {
          defaultProps: {
            arrow: true,
            enterDelay: 400,
          },
        },

        MuiAlert: {
          styleOverrides: {
            root: {
              borderRadius: 10,
              alignItems: 'center',
            },
          },
        },

        MuiMenu: {
          styleOverrides: {
            paper: {
              border: `1px solid ${border}`,
              borderRadius: 12,
              boxShadow: '0 12px 36px rgba(15,23,42,0.13)',
            },
          },
        },
      },
    },
    ruRU,
  )
}
