import { http, HttpResponse } from 'msw'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { server } from '../../test/server'
import type { Room } from '@/types'
import { BookingDialog } from './BookingDialog'

const { notifyMock } = vi.hoisted(() => ({
  notifyMock: vi.fn(),
}))

vi.mock('@/context/NotificationContext', () => ({
  useNotify: () => notifyMock,
}))

const room: Room = {
  id: 'unit-room-1',
  code: 'A-101',
  name: 'Test room',
  capacity: 20,
  description: null,
  maintenance: false,
  status: 'available',
  equipment: [],
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
}

function localInput(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0')

  return [
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  ].join('T')
}

function futureInterval(): { startAt: string; endAt: string } {
  const start = new Date()
  start.setDate(start.getDate() + 2)
  start.setHours(10, 15, 0, 0)

  const end = new Date(start)
  end.setHours(end.getHours() + 1)

  return {
    startAt: localInput(start),
    endAt: localInput(end),
  }
}

function installRoomsHandler(): void {
  server.use(
    http.get(/\/rooms$/, () =>
      HttpResponse.json({
        items: [room],
        page: 1,
        pageSize: 100,
        total: 1,
        totalPages: 1,
      }),
    ),
  )
}

function titleInput(): HTMLElement {
  const input = screen.getAllByRole('textbox')[0]
  if (!input) {
    throw new Error('Booking title input was not rendered.')
  }
  return input
}

function submitButton(): HTMLElement {
  const buttons = screen.getAllByRole('button')
  const button = buttons[buttons.length - 1]
  if (!button) {
    throw new Error('Booking submit button was not rendered.')
  }
  return button
}

describe('BookingDialog', () => {
  it('sends local datetime values as UTC when creating a booking', async () => {
    const user = userEvent.setup()
    const interval = futureInterval()
    const onSaved = vi.fn()
    let availabilityPayload: Record<string, unknown> | null = null
    let bookingPayload: Record<string, unknown> | null = null

    installRoomsHandler()

    server.use(
      http.post(/\/availability\/check$/, async ({ request }) => {
        availabilityPayload =
          (await request.json()) as Record<string, unknown>

        return HttpResponse.json({
          available: true,
          reason: null,
          conflict: null,
        })
      }),
      http.post(/\/bookings$/, async ({ request }) => {
        bookingPayload = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ id: 'unit-booking-1' })
      }),
    )

    render(
      <BookingDialog
        initialRoom={room}
        initialStart={interval.startAt}
        initialEnd={interval.endAt}
        onClose={vi.fn()}
        onSaved={onSaved}
      />,
    )

    await user.type(titleInput(), 'Vitest UTC booking')

    await waitFor(
      () => {
        expect(submitButton()).toBeEnabled()
      },
      { timeout: 5000 },
    )

    await user.click(submitButton())

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledTimes(1)
    })

    expect(availabilityPayload).toEqual({
      roomId: room.id,
      startAt: new Date(interval.startAt).toISOString(),
      endAt: new Date(interval.endAt).toISOString(),
      participantsCount: 1,
    })

    expect(bookingPayload).toEqual({
      title: 'Vitest UTC booking',
      roomId: room.id,
      startAt: new Date(interval.startAt).toISOString(),
      endAt: new Date(interval.endAt).toISOString(),
      participantsCount: 1,
      comment: '',
    })
  })

  it('displays an availability conflict and keeps booking submission disabled', async () => {
    const user = userEvent.setup()
    const interval = futureInterval()
    const conflictReason = 'Room is already occupied.'
    let createRequests = 0

    installRoomsHandler()

    server.use(
      http.post(/\/availability\/check$/, () =>
        HttpResponse.json({
          available: false,
          reason: conflictReason,
          conflict: {
            id: 'existing-unit-booking',
            startAt: new Date(interval.startAt).toISOString(),
            endAt: new Date(interval.endAt).toISOString(),
          },
        }),
      ),
      http.post(/\/bookings$/, () => {
        createRequests += 1
        return HttpResponse.json({ id: 'unexpected-unit-booking' })
      }),
    )

    render(
      <BookingDialog
        initialRoom={room}
        initialStart={interval.startAt}
        initialEnd={interval.endAt}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    )

    await user.type(titleInput(), 'Conflicting booking')

    await screen.findByText(conflictReason)

    expect(submitButton()).toBeDisabled()
    expect(createRequests).toBe(0)
  })
})