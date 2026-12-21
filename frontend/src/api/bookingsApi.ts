import { http } from './http'
import type {
  AvailabilityInput,
  AvailabilityResult,
  Booking,
  BookingInput,
  BookingQuery,
  PageResult,
} from '@/types'

export const bookingsApi = {
  async list(
    params: BookingQuery = {},
    signal?: AbortSignal,
  ): Promise<PageResult<Booking>> {
    const { data } = await http.get<PageResult<Booking>>(
      '/bookings',
      { params, signal },
    )

    return data
  },

  async get(id: string): Promise<Booking> {
    const { data } = await http.get<Booking>(
      `/bookings/${encodeURIComponent(id)}`,
    )

    return data
  },

  async create(payload: BookingInput): Promise<Booking> {
    const { data } = await http.post<Booking>('/bookings', payload)
    return data
  },

  async update(
    id: string,
    payload: Partial<BookingInput>,
  ): Promise<Booking> {
    const { data } = await http.patch<Booking>(
      `/bookings/${encodeURIComponent(id)}`,
      payload,
    )

    return data
  },

  async remove(id: string): Promise<void> {
    await http.delete(`/bookings/${encodeURIComponent(id)}`)
  },

  async availability(
    payload: AvailabilityInput,
    signal?: AbortSignal,
  ): Promise<AvailabilityResult> {
    const { data } = await http.post<AvailabilityResult>(
      '/availability/check',
      payload,
      { signal },
    )

    return data
  },
}
