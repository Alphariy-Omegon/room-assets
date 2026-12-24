import { randomUUID } from 'node:crypto'
import {
  expect,
  test,
  type Page,
  type Route,
} from '@playwright/test'

const mockUser = {
  id: 'playwright-user-1',
  name: 'Playwright UI user',
  email: 'playwright-user@example.invalid',
  role: 'USER',
}

const mockRoom = {
  id: 'playwright-room-1',
  code: 'PW-101',
  name: 'UI test room',
  capacity: 20,
  description: null,
  maintenance: false,
  status: 'available',
  equipment: [],
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
}

const loginErrorText = 'Mock sign-in rejected by the UI test.'
const conflictText = 'A conflicting booking already exists.'

interface MockBooking {
  id: string
  title: string
  roomId: string
  userId: string
  startAt: string
  endAt: string
  participantsCount: number
  comment: string | null
  room: {
    id: string
    code: string
    name: string
    capacity: number
  }
  organizer: {
    id: string
    name: string
  }
  status: 'upcoming'
  canEdit: boolean
  canDelete: boolean
  createdAt: string
  updatedAt: string
}

interface ApiState {
  loginRequests: number
  availabilityRequests: Array<Record<string, unknown>>
  createRequests: Array<Record<string, unknown>>
  bookings: MockBooking[]
  unhandledRequests: string[]
}

interface ApiOptions {
  rejectLogin?: boolean
  availabilityConflict?: boolean
}

function requestBody(route: Route): Record<string, unknown> {
  const rawBody = route.request().postData()
  return rawBody
    ? (JSON.parse(rawBody) as Record<string, unknown>)
    : {}
}

function corsHeaders(route: Route): Record<string, string> {
  const headers = route.request().headers()

  return {
    'access-control-allow-origin': headers.origin ?? '*',
    'access-control-allow-methods':
      'GET, POST, PATCH, PUT, DELETE, OPTIONS',
    'access-control-allow-headers':
      headers['access-control-request-headers'] ??
      'authorization,content-type',
    'access-control-allow-credentials': 'true',
    'access-control-max-age': '600',
    vary: 'Origin',
  }
}

async function respondJson(
  route: Route,
  body: unknown,
  status = 200,
  contentType = 'application/json',
): Promise<void> {
  await route.fulfill({
    status,
    contentType,
    headers: corsHeaders(route),
    body: JSON.stringify(body),
  })
}

function paginated<T>(items: T[]) {
  return {
    items,
    page: 1,
    pageSize: 100,
    total: items.length,
    totalPages: 1,
  }
}

async function installApiMocks(
  page: Page,
  options: ApiOptions = {},
): Promise<ApiState> {
  const state: ApiState = {
    loginRequests: 0,
    availabilityRequests: [],
    createRequests: [],
    bookings: [],
    unhandledRequests: [],
  }

  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const method = request.method()
    const url = new URL(request.url())
    const apiMarker = url.pathname.lastIndexOf('/api/')
    const endpoint =
      apiMarker >= 0
        ? url.pathname.slice(apiMarker + '/api'.length)
        : url.pathname

    if (method === 'OPTIONS') {
      await route.fulfill({
        status: 204,
        headers: corsHeaders(route),
      })
      return
    }

    if (method === 'POST' && endpoint === '/auth/login') {
      state.loginRequests += 1

      if (options.rejectLogin) {
        await respondJson(
          route,
          {
            type: 'about:blank',
            title: loginErrorText,
            status: 401,
            detail: loginErrorText,
            message: loginErrorText,
          },
          401,
          'application/problem+json',
        )
        return
      }

      await respondJson(route, {
        token: randomUUID(),
        expiresIn: 3600,
        user: mockUser,
      })
      return
    }

    if (method === 'GET' && endpoint === '/me') {
      await respondJson(route, mockUser)
      return
    }

    if (method === 'POST' && endpoint === '/auth/logout') {
      await respondJson(route, {})
      return
    }

    if (method === 'GET' && endpoint === '/rooms/stats') {
      await respondJson(route, {
        total: 1,
        available: 1,
        booked: 0,
        maintenance: 0,
      })
      return
    }

    if (method === 'GET' && endpoint === '/rooms') {
      await respondJson(route, paginated([mockRoom]))
      return
    }

    if (method === 'GET' && endpoint === '/equipment') {
      await respondJson(route, [])
      return
    }

    if (method === 'GET' && endpoint === '/bookings') {
      await respondJson(route, paginated(state.bookings))
      return
    }

    if (method === 'POST' && endpoint === '/availability/check') {
      const payload = requestBody(route)
      state.availabilityRequests.push(payload)

      if (options.availabilityConflict) {
        await respondJson(route, {
          available: false,
          reason: conflictText,
          conflict: {
            id: 'playwright-existing-booking',
            startAt:
              typeof payload.startAt === 'string'
                ? payload.startAt
                : '2025-01-01T10:00:00.000Z',
            endAt:
              typeof payload.endAt === 'string'
                ? payload.endAt
                : '2025-01-01T11:00:00.000Z',
          },
        })
        return
      }

      await respondJson(route, {
        available: true,
        reason: null,
        conflict: null,
      })
      return
    }

    if (method === 'POST' && endpoint === '/bookings') {
      const payload = requestBody(route)
      state.createRequests.push(payload)

      const now = new Date().toISOString()
      const booking: MockBooking = {
        id: `playwright-booking-${state.bookings.length + 1}`,
        title: String(payload.title ?? ''),
        roomId: String(payload.roomId ?? mockRoom.id),
        userId: mockUser.id,
        startAt: String(payload.startAt ?? ''),
        endAt: String(payload.endAt ?? ''),
        participantsCount: Number(payload.participantsCount ?? 1),
        comment:
          typeof payload.comment === 'string'
            ? payload.comment
            : null,
        room: {
          id: mockRoom.id,
          code: mockRoom.code,
          name: mockRoom.name,
          capacity: mockRoom.capacity,
        },
        organizer: {
          id: mockUser.id,
          name: mockUser.name,
        },
        status: 'upcoming',
        canEdit: true,
        canDelete: true,
        createdAt: now,
        updatedAt: now,
      }

      state.bookings.push(booking)
      await respondJson(route, booking, 201)
      return
    }

    const description = `${method} ${endpoint}`
    state.unhandledRequests.push(description)

    await respondJson(
      route,
      {
        type: 'about:blank',
        title: 'Unhandled UI test API request',
        status: 501,
        detail: description,
      },
      501,
      'application/problem+json',
    )
  })

  return state
}

function localDateTime(date: Date): string {
  const pad = (value: number): string =>
    String(value).padStart(2, '0')

  return [
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  ].join('T')
}

function futureInterval(): { startAt: string; endAt: string } {
  const start = new Date()
  start.setDate(start.getDate() + 3)
  start.setHours(10, 15, 0, 0)

  const end = new Date(start)
  end.setHours(end.getHours() + 1)

  return {
    startAt: localDateTime(start),
    endAt: localDateTime(end),
  }
}

async function signInAndOpenBookings(page: Page): Promise<void> {
  await page.goto('#/login')

  await page.getByLabel('Электронная почта').fill(mockUser.email)
  await page.locator('input[autocomplete="current-password"]').fill(randomUUID())
  await page.locator('form button[type="submit"]').click()

  await expect(page).toHaveURL(/#\/catalog$/)

  await page.evaluate(() => {
    window.location.hash = '/bookings'
  })

  await expect(
    page.getByRole('button', {
      name: 'Новое бронирование',
      exact: true,
    }),
  ).toBeVisible()
}

async function openBookingDialog(page: Page) {
  await page
    .getByRole('button', {
      name: 'Новое бронирование',
      exact: true,
    })
    .click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()

  const roomInput = dialog.getByRole('combobox', {
    name: 'Аудитория',
  })

  await roomInput.click()
  await page
    .getByRole('option', { name: /PW-101.*UI test room/ })
    .click()

  return dialog
}

test('shows the API error when login is rejected', async ({ page }) => {
  const state = await installApiMocks(page, {
    rejectLogin: true,
  })

  await page.goto('#/login')
  await page.getByLabel('Электронная почта').fill(mockUser.email)
  await page.locator('input[autocomplete="current-password"]').fill(randomUUID())
  await page.locator('form button[type="submit"]').click()

  await expect(page.getByRole('alert')).toContainText(loginErrorText)
  expect(state.loginRequests).toBe(1)
  expect(state.unhandledRequests).toEqual([])
})

test('creates a booking through the UI and sends UTC timestamps', async ({
  page,
}) => {
  const state = await installApiMocks(page)

  await signInAndOpenBookings(page)

  const dialog = await openBookingDialog(page)
  const interval = futureInterval()
  const bookingTitle = 'Playwright UI booking'

  await dialog
    .getByLabel(/^Название мероприятия\s*\*?$/)
    .fill(bookingTitle)
  await dialog.getByLabel(/^Начало\s*\*?$/).fill(interval.startAt)
  await dialog.getByLabel(/^Окончание\s*\*?$/).fill(interval.endAt)
  await dialog.getByLabel(/^Количество участников\s*\*?$/).fill('3')

  const expectedUtc = await page.evaluate((localInterval) => {
    return {
      startAt: new Date(localInterval.startAt).toISOString(),
      endAt: new Date(localInterval.endAt).toISOString(),
    }
  }, interval)

  const submitButton = dialog.getByRole('button', {
    name: 'Забронировать',
    exact: true,
  })

  await expect(submitButton).toBeEnabled({ timeout: 10_000 })
  await submitButton.click()

  await expect(dialog).not.toBeVisible()
  await expect(
    page.getByText(bookingTitle, { exact: true }),
  ).toBeVisible()

  expect(state.availabilityRequests).toContainEqual({
    roomId: mockRoom.id,
    startAt: expectedUtc.startAt,
    endAt: expectedUtc.endAt,
    participantsCount: 3,
  })

  expect(state.createRequests).toContainEqual({
    title: bookingTitle,
    roomId: mockRoom.id,
    startAt: expectedUtc.startAt,
    endAt: expectedUtc.endAt,
    participantsCount: 3,
    comment: '',
  })

  expect(state.unhandledRequests).toEqual([])
})

test('shows a mocked booking conflict and prevents submission', async ({
  page,
}) => {
  const state = await installApiMocks(page, {
    availabilityConflict: true,
  })

  await signInAndOpenBookings(page)

  const dialog = await openBookingDialog(page)
  const interval = futureInterval()

  await dialog
    .getByLabel(/^Название мероприятия\s*\*?$/)
    .fill('Playwright conflicting booking')
  await dialog.getByLabel(/^Начало\s*\*?$/).fill(interval.startAt)
  await dialog.getByLabel(/^Окончание\s*\*?$/).fill(interval.endAt)

  await expect(page.getByText(conflictText)).toBeVisible()

  await expect(
    dialog.getByRole('button', {
      name: 'Забронировать',
      exact: true,
    }),
  ).toBeDisabled()

  expect(state.createRequests).toHaveLength(0)
  expect(state.unhandledRequests).toEqual([])
})