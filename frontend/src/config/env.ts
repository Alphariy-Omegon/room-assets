export const APP_TITLE =
  import.meta.env.VITE_APP_TITLE || 'Room Booking'

export const API_URL =
  import.meta.env.VITE_API_URL || '/api'

export const USE_MOCKS =
  import.meta.env.DEV &&
  import.meta.env.VITE_USE_MOCKS === 'true'
