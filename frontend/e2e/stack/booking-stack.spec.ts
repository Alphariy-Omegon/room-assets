import { randomUUID } from 'node:crypto'
import {
  expect,
  test,
  type Locator,
  type Page,
} from '@playwright/test'

const userEmail = 'user@room.local'

interface LocalInterval {
  startAt: string
  endAt: string
}

interface UtcInterval {
  startAt: string
  endAt: string
}

interface AvailabilityPayload extends UtcInterval {
  roomId: string
  participantsCount?: number
}

interface AvailabilityResult {
  available: boolean
  reason: string | null
  conflict: {
    id: string
    startAt: string
    endAt: string
  } | null
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function localInput(date: Date): string {
  return [
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  ].join('T')
}

function futureInterval(): LocalInterval {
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

function isApiResponse(
  response: {
    url(): string
    request(): {
      method(): string
    }
  },
  endpoint: string,
  method: string,
): boolean {
  try {
    const url = new URL(response.url())
    return (
      url.pathname.endsWith(endpoint) &&
      response.request().method() === method
    )
  } catch {
    return false
  }
}

async function signInAndOpenBookings(page: Page): Promise<void> {
  const password = process.env.E2E_USER_PASSWORD
  if (!password) {
    throw new Error('The stack workflow did not provide E2E_USER_PASSWORD.')
  }

  await page.goto('#/login')
  await page.getByLabel('Электронная почта').fill(userEmail)
  await page
    .locator('input[autocomplete="current-password"]')
    .fill(password)

  const loginResponsePromise = page.waitForResponse((response) =>
    isApiResponse(response, '/api/auth/login', 'POST'),
  )

  await page.locator('form button[type="submit"]').click()

  const loginResponse = await loginResponsePromise
  expect(loginResponse.status()).toBe(200)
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

async function openBookingDialog(page: Page): Promise<Locator> {
  await page
    .getByRole('button', {
      name: 'Новое бронирование',
      exact: true,
    })
    .click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  return dialog
}

async function selectRoom(
  page: Page,
  dialog: Locator,
  preferredLabel?: string,
): Promise<string> {
  const autocomplete = dialog.getByRole('combobox', {
    name: 'Аудитория',
  })

  await autocomplete.click()

  const availableOptions = page.locator(
    '[role="option"]:not([aria-disabled="true"])',
  )

  const option = preferredLabel
    ? availableOptions.filter({ hasText: preferredLabel }).first()
    : availableOptions.first()

  await expect(option).toBeVisible({ timeout: 20_000 })
  await option.click()

  const selectedLabel = await autocomplete.inputValue()
  expect(selectedLabel).not.toBe('')
  return selectedLabel
}

async function fillIntervalAndWaitForAvailability(
  page: Page,
  dialog: Locator,
  interval: LocalInterval,
): Promise<{
  response: Awaited<ReturnType<Page['waitForResponse']>>
  expected: UtcInterval
  payload: AvailabilityPayload
}> {
  const expected = await page.evaluate((localInterval) => ({
    startAt: new Date(localInterval.startAt).toISOString(),
    endAt: new Date(localInterval.endAt).toISOString(),
  }), interval)

  const responsePromise = page.waitForResponse((response) => {
    if (!isApiResponse(response, '/api/availability/check', 'POST')) {
      return false
    }

    try {
      const payload = response.request().postDataJSON() as Partial<AvailabilityPayload>
      return (
        payload.startAt === expected.startAt &&
        payload.endAt === expected.endAt
      )
    } catch {
      return false
    }
  }, { timeout: 30_000 })

  await dialog.getByLabel(/^Начало\s*\*?$/).fill(interval.startAt)
  await dialog.getByLabel(/^Окончание\s*\*?$/).fill(interval.endAt)

  const response = await responsePromise
  const payload = response.request().postDataJSON() as AvailabilityPayload

  return {
    response,
    expected,
    payload,
  }
}

test('real stack: signs in, creates a booking and rejects an overlap', async ({
  page,
}) => {
  const bookingCreateRequests: string[] = []

  page.on('request', (request) => {
    if (isApiResponse(
      {
        url: () => request.url(),
        request: () => request,
      },
      '/api/bookings',
      'POST',
    )) {
      bookingCreateRequests.push(request.url())
    }
  })

  await signInAndOpenBookings(page)

  const interval = futureInterval()
  const title = `Stack E2E ${randomUUID()}`
  const dialog = await openBookingDialog(page)
  const selectedRoomLabel = await selectRoom(page, dialog)

  await dialog
    .getByLabel(/^Название мероприятия\s*\*?$/)
    .fill(title)

  const availableCheck =
    await fillIntervalAndWaitForAvailability(page, dialog, interval)

  expect(availableCheck.response.status()).toBe(200)
  expect(availableCheck.payload.startAt).toBe(availableCheck.expected.startAt)
  expect(availableCheck.payload.endAt).toBe(availableCheck.expected.endAt)

  const availability =
    await availableCheck.response.json() as AvailabilityResult
  expect(availability.available).toBe(true)

  const createResponsePromise = page.waitForResponse((response) =>
    isApiResponse(response, '/api/bookings', 'POST'),
  )

  const submitButton = dialog.getByRole('button', {
    name: 'Забронировать',
    exact: true,
  })

  await expect(submitButton).toBeEnabled()
  await submitButton.click()

  const createResponse = await createResponsePromise
  expect(createResponse.status()).toBe(201)

  const createdBooking = await createResponse.json() as {
    id: string
    title: string
    roomId: string
    startAt: string
    endAt: string
  }

  expect(createdBooking.title).toBe(title)
  expect(createdBooking.roomId).toBe(availableCheck.payload.roomId)
  expect(Date.parse(createdBooking.startAt)).toBe(
    Date.parse(availableCheck.expected.startAt),
  )
  expect(Date.parse(createdBooking.endAt)).toBe(
    Date.parse(availableCheck.expected.endAt),
  )
  expect(bookingCreateRequests).toHaveLength(1)

  await expect(dialog).not.toBeVisible()
  const bookingSearch = page.getByRole('textbox', {
    name: 'Поиск бронирований',
    exact: true,
  })
  const searchResponsePromise = page.waitForResponse((response) => {
    if (!isApiResponse(response, '/api/bookings', 'GET')) {
      return false
    }
    return new URL(response.url()).searchParams.get('q') === title
  })
  await bookingSearch.fill(title)
  const searchResponse = await searchResponsePromise
  expect(searchResponse.status()).toBe(200)
  const searchResult = await searchResponse.json() as {
    items: Array<{ id: string; title: string }>
  }
  expect(
    searchResult.items.some(
      (booking) =>
        booking.id === createdBooking.id && booking.title === title,
    ),
  ).toBe(true)
  await expect(page.getByText(title, { exact: true })).toBeVisible()

  const conflictDialog = await openBookingDialog(page)
  const conflictRoomLabel = await selectRoom(
    page,
    conflictDialog,
    selectedRoomLabel,
  )
  expect(conflictRoomLabel).toBe(selectedRoomLabel)

  await conflictDialog
    .getByLabel(/^Название мероприятия\s*\*?$/)
    .fill(`Conflicting ${title}`)

  const conflictCheck =
    await fillIntervalAndWaitForAvailability(page, conflictDialog, interval)

  expect(conflictCheck.response.status()).toBe(200)
  expect(conflictCheck.payload.roomId).toBe(availableCheck.payload.roomId)

  const conflictAvailability =
    await conflictCheck.response.json() as AvailabilityResult
  expect(conflictAvailability.available).toBe(false)
  expect(conflictAvailability.conflict).not.toBeNull()

  await expect(
    conflictDialog.getByRole('alert').filter({ hasText: /Занято:/ }),
  ).toBeVisible()

  await expect(
    conflictDialog.getByRole('button', {
      name: 'Забронировать',
      exact: true,
    }),
  ).toBeDisabled()

  expect(bookingCreateRequests).toHaveLength(1)
})