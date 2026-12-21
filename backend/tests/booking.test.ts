import {
  after,
  before,
  describe,
  test,
} from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import type { FastifyInstance } from 'fastify'

if (
  process.env.ROOM_BOOKING_TEST !== 'true' ||
  !process.env.DATABASE_URL ||
  process.env.DATABASE_URL !== process.env.TEST_DATABASE_URL
) {
  throw new Error(
    'Use the isolated integration test runner. Test cancelled.',
  )
}

const target = new URL(process.env.DATABASE_URL)

if (
  target.pathname !== '/room_booking_test' ||
  !['127.0.0.1', 'localhost'].includes(target.hostname) ||
  !['5432', '55432'].includes(target.port)
) {
  throw new Error('Unsafe test database. Test cancelled.')
}

const { buildApp } = await import('../src/app.js')

const { PrismaClient } = await import(
  '../src/generated/prisma/client.js'
)

const db = new PrismaClient()

const prefix = randomUUID().replaceAll('-', '').slice(0, 8)
const password = `Test!${randomBytes(16).toString('hex')}`

const adminEmail = `admin-${prefix}@example.com`
const userEmail = `user-${prefix}@example.com`

const base = new Date()

base.setUTCDate(base.getUTCDate() + 10)
base.setUTCHours(10, 0, 0, 0)

function time(minutes: number): string {
  return new Date(
    base.getTime() + minutes * 60_000,
  ).toISOString()
}

let app: FastifyInstance

let adminToken = ''
let userToken = ''

let adminId = ''
let userId = ''

let roomA = ''
let roomB = ''
let maintenanceRoom = ''

let bookingId = ''
let databaseVerified = false

const createdRooms = new Set<string>()

const roomCode = `T${prefix.slice(0, 6)}`

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE'

async function request(
  method: Method,
  url: string,
  token?: string,
  payload?: object,
) {
  return app.inject({
    method,
    url,
    headers: token
      ? { authorization: `Bearer ${token}` }
      : {},
    ...(payload ? { payload } : {}),
  })
}

function expectStatus(
  response: {
    statusCode: number
    body: string
  },
  expected: number | number[],
) {
  const codes = Array.isArray(expected)
    ? expected
    : [expected]

  if (!codes.includes(response.statusCode)) {
    let detail = ''

    try {
      const body = JSON.parse(response.body)

      detail = String(
        body.detail ??
        body.message ??
        body.title ??
        '',
      ).slice(0, 400)
    } catch {
      detail = 'Non-JSON response'
    }

    assert.fail(
      `Expected HTTP ${codes.join(' or ')}, ` +
      `received ${response.statusCode}. ${detail}`,
    )
  }
}

function payload(
  roomId: string,
  startMinutes: number,
  endMinutes: number,
) {
  return {
    roomId,
    title: `Тестовое мероприятие ${prefix}`,
    startAt: time(startMinutes),
    endAt: time(endMinutes),
    participantsCount: 10,
    comment: 'Интеграционный тест',
  }
}

async function create(
  roomId: string,
  start: number,
  end: number,
  token = adminToken,
) {
  return request(
    'POST',
    '/api/bookings',
    token,
    payload(roomId, start, end),
  )
}

async function login(email: string): Promise<string> {
  const response = await request(
    'POST',
    '/api/auth/login',
    undefined,
    { email, password },
  )

  expectStatus(response, 200)

  const result = response.json()

  assert.equal(typeof result.token, 'string')
  assert.ok(result.token.length > 20)
  assert.equal(result.user.email, email)

  return result.token
}

describe(
  'Room Booking — integration tests',
  { concurrency: false },
  () => {
    before(async () => {
      const result = await db.$queryRaw<
        Array<{ name: string }>
      >`SELECT current_database() AS name`

      assert.equal(
        result[0]?.name,
        'room_booking_test',
        'Unexpected database name',
      )

      databaseVerified = true

      const passwordHash = await bcrypt.hash(password, 10)

      const admin = await db.user.create({
        data: {
          email: adminEmail,
          name: 'Тестовый администратор',
          passwordHash,
          role: 'ADMIN',
        },
      })

      adminId = admin.id

      const user = await db.user.create({
        data: {
          email: userEmail,
          name: 'Тестовый пользователь',
          passwordHash,
          role: 'USER',
        },
      })

      userId = user.id

      const first = await db.room.create({
        data: {
          code: `${roomCode}A`,
          name: `Тестовая аудитория A ${prefix}`,
          capacity: 30,
          maintenance: false,
        },
      })

      roomA = first.id
      createdRooms.add(first.id)

      const second = await db.room.create({
        data: {
          code: `${roomCode}B`,
          name: `Тестовая аудитория B ${prefix}`,
          capacity: 50,
          maintenance: false,
        },
      })

      roomB = second.id
      createdRooms.add(second.id)

      const third = await db.room.create({
        data: {
          code: `${roomCode}C`,
          name: `Аудитория на обслуживании ${prefix}`,
          capacity: 40,
          maintenance: true,
        },
      })

      maintenanceRoom = third.id
      createdRooms.add(third.id)

      app = await buildApp({ logger: false })
      await app.ready()

      adminToken = await login(adminEmail)
      userToken = await login(userEmail)

      const initial = await create(roomA, 0, 120)

      expectStatus(initial, 201)

      bookingId = initial.json().id

      assert.ok(bookingId)
    })

    after(async () => {
      try {
        if (app) await app.close()
      } finally {
        try {
          if (databaseVerified) {
            const ids = [...createdRooms]

            const users = [
              adminId,
              userId,
            ].filter(Boolean)

            if (ids.length) {
              await db.booking.deleteMany({
                where: {
                  roomId: { in: ids },
                },
              })

              await db.roomEquipment.deleteMany({
                where: {
                  roomId: { in: ids },
                },
              })

              await db.room.deleteMany({
                where: {
                  id: { in: ids },
                },
              })
            }

            if (users.length) {
              await db.user.deleteMany({
                where: {
                  id: { in: users },
                },
              })
            }
          }
        } finally {
          await db.$disconnect()
        }
      }
    })

    test('01. Health check returns 200', async () => {
      const response = await request(
        'GET',
        '/api/health',
      )

      expectStatus(response, 200)
      assert.equal(response.json().ok, true)
    })

    test('02. Administrator authentication', async () => {
      const token = await login(adminEmail)
      assert.ok(token)
    })

    test('03. User authentication', async () => {
      const token = await login(userEmail)
      assert.ok(token)
    })

    test('04. Protected route requires authorization', async () => {
      const response = await request(
        'GET',
        '/api/rooms',
      )

      expectStatus(response, 401)
    })

    test('05. Current user information', async () => {
      const response = await request(
        'GET',
        '/api/me',
        userToken,
      )

      expectStatus(response, 200)

      const user = response.json()

      assert.equal(user.id, userId)
      assert.equal(user.role, 'USER')
      assert.equal(user.email, userEmail)
      assert.equal('passwordHash' in user, false)
    })

    test('06. Administrator creates a room', async () => {
      const response = await request(
        'POST',
        '/api/rooms',
        adminToken,
        {
          code: `${roomCode}D`,
          name: `Новая аудитория ${prefix}`,
          capacity: 25,
          maintenance: false,
          equipment: [],
        },
      )

      expectStatus(response, 201)

      const room = response.json()

      assert.ok(room.id)
      createdRooms.add(room.id)

      assert.equal(room.capacity, 25)

      const saved = await db.room.findUnique({
        where: { id: room.id },
      })

      assert.ok(saved)
      assert.equal(saved.capacity, 25)
    })

    test('07. User cannot create a room', async () => {
      const response = await request(
        'POST',
        '/api/rooms',
        userToken,
        {
          code: `${roomCode}E`,
          name: 'Аудитория обычного пользователя',
          capacity: 20,
          maintenance: false,
          equipment: [],
        },
      )

      expectStatus(response, 403)
    })

    test('08. Room catalog and pagination', async () => {
      const response = await request(
        'GET',
        '/api/rooms?page=1&pageSize=2',
        userToken,
      )

      expectStatus(response, 200)

      const result = response.json()

      assert.ok(Array.isArray(result.items))
      assert.equal(result.page, 1)
      assert.equal(result.pageSize, 2)

      assert.ok(result.items.length <= 2)
      assert.ok(result.total >= 3)
    })

    test('09. Search by room code', async () => {
      const query = encodeURIComponent(`${roomCode}A`)

      const response = await request(
        'GET',
        `/api/rooms?q=${query}`,
        userToken,
      )

      expectStatus(response, 200)

      const result = response.json()

      assert.ok(
        result.items.some(
          (item: { id: string }) => item.id === roomA,
        ),
      )
    })

    test('10. Room capacity filter', async () => {
      const response = await request(
        'GET',
        '/api/rooms?capacityMin=45&capacityMax=55&pageSize=100',
        userToken,
      )

      expectStatus(response, 200)

      const result = response.json()

      assert.ok(result.items.length > 0)

      for (const room of result.items) {
        assert.ok(room.capacity >= 45)
        assert.ok(room.capacity <= 55)
      }
    })

    test('11. Create a valid booking', async () => {
      const response = await create(
        roomB,
        300,
        360,
        userToken,
      )

      expectStatus(response, 201)

      const result = response.json()

      assert.equal(result.userId, userId)
      assert.equal(result.roomId, roomB)

      const saved = await db.booking.findUnique({
        where: { id: result.id },
      })

      assert.ok(saved)
      assert.equal(saved.userId, userId)
    })

    test('12. UTC is preserved in API and PostgreSQL', async () => {
      const response = await request(
        'GET',
        `/api/bookings/${bookingId}`,
        adminToken,
      )

      expectStatus(response, 200)

      const result = response.json()

      assert.equal(
        new Date(result.startAt).toISOString(),
        time(0),
      )

      assert.equal(
        new Date(result.endAt).toISOString(),
        time(120),
      )

      assert.match(result.startAt, /Z$/)
      assert.match(result.endAt, /Z$/)

      const stored = await db.booking.findUnique({
        where: { id: bookingId },
      })

      assert.ok(stored)
      assert.equal(stored.startAt.toISOString(), time(0))
      assert.equal(stored.endAt.toISOString(), time(120))
    })

    test('13. Invalid date format is rejected', async () => {
      const response = await request(
        'POST',
        '/api/bookings',
        adminToken,
        {
          ...payload(roomA, 300, 360),
          startAt: 'invalid-date',
        },
      )

      expectStatus(response, 400)
    })

    test('14. Zero duration is rejected', async () => {
      const response = await create(roomA, 300, 300)

      expectStatus(response, [400, 422])
    })

    test('15. End before start is rejected', async () => {
      const response = await create(roomA, 360, 300)

      expectStatus(response, [400, 422])
    })

    test('16. Booking in the past is rejected', async () => {
      const response = await request(
        'POST',
        '/api/bookings',
        adminToken,
        {
          ...payload(roomA, 0, 60),
          startAt: new Date(
            Date.now() - 7200000,
          ).toISOString(),
          endAt: new Date(
            Date.now() - 3600000,
          ).toISOString(),
        },
      )

      expectStatus(response, [400, 422])
    })

    const conflicts = [
      {
        name: '17. Partial overlap from the left',
        start: -60,
        end: 30,
      },
      {
        name: '18. Partial overlap from the right',
        start: 90,
        end: 180,
      },
      {
        name: '19. Identical interval',
        start: 0,
        end: 120,
      },
      {
        name: '20. Nested interval',
        start: 30,
        end: 60,
      },
      {
        name: '21. Enclosing interval',
        start: -60,
        end: 180,
      },
    ]

    for (const scenario of conflicts) {
      test(scenario.name, async () => {
        const beforeCount = await db.booking.count({
          where: { roomId: roomA },
        })

        const response = await create(
          roomA,
          scenario.start,
          scenario.end,
        )

        expectStatus(response, 409)

        const problem = response.json()

        assert.equal(problem.status, 409)
        assert.ok(problem.detail)

        const contentType = String(
          response.headers['content-type'],
        )

        assert.match(
          contentType,
          /application\/problem\+json/i,
        )

        const afterCount = await db.booking.count({
          where: { roomId: roomA },
        })

        assert.equal(beforeCount, afterCount)
      })
    }

    test('22. Adjacent interval before existing booking', async () => {
      const response = await create(roomA, -60, 0)

      expectStatus(response, 201)
    })

    test('23. Adjacent interval after existing booking', async () => {
      const response = await create(roomA, 120, 180)

      expectStatus(response, 201)
    })

    test('24. Same interval in another room', async () => {
      const response = await create(roomB, 0, 120)

      expectStatus(response, 201)
    })

    test('25. Room capacity cannot be exceeded', async () => {
      const response = await request(
        'POST',
        '/api/bookings',
        adminToken,
        {
          ...payload(roomA, 420, 480),
          participantsCount: 31,
        },
      )

      expectStatus(response, [409, 422])
    })

    test('26. Maintenance room cannot be booked', async () => {
      const response = await create(
        maintenanceRoom,
        300,
        360,
      )

      expectStatus(response, [409, 422])
    })

    test('27. Missing room returns 404', async () => {
      const response = await create(
        'cm00000000000000000000000',
        300,
        360,
      )

      expectStatus(response, 404)
    })

    test('28. Availability detects a conflict', async () => {
      const response = await request(
        'POST',
        '/api/availability/check',
        userToken,
        {
          roomId: roomA,
          startAt: time(20),
          endAt: time(80),
          participantsCount: 5,
        },
      )

      expectStatus(response, 200)

      const result = response.json()

      assert.equal(result.available, false)
      assert.ok(result.reason)
      assert.ok(result.conflict)
      assert.equal(result.conflict.id, bookingId)
    })

    test('29. Free interval is available', async () => {
      const response = await request(
        'POST',
        '/api/availability/check',
        userToken,
        {
          roomId: roomA,
          startAt: time(420),
          endAt: time(480),
          participantsCount: 5,
        },
      )

      expectStatus(response, 200)

      const result = response.json()

      assert.equal(result.available, true)
      assert.equal(result.conflict, null)
    })

    test('30. Booking update ignores itself', async () => {
      const response = await request(
        'PATCH',
        `/api/bookings/${bookingId}`,
        adminToken,
        {
          title: 'Изменённое мероприятие',
          startAt: time(0),
          endAt: time(120),
        },
      )

      expectStatus(response, 200)

      assert.equal(
        response.json().title,
        'Изменённое мероприятие',
      )
    })

    test('31. Conflicting update is rejected', async () => {
      const first = await create(roomA, 600, 660)

      expectStatus(first, 201)

      const id = first.json().id

      const response = await request(
        'PATCH',
        `/api/bookings/${id}`,
        adminToken,
        {
          startAt: time(10),
          endAt: time(90),
        },
      )

      expectStatus(response, 409)

      const saved = await db.booking.findUnique({
        where: { id },
      })

      assert.ok(saved)
      assert.equal(saved.startAt.toISOString(), time(600))
      assert.equal(saved.endAt.toISOString(), time(660))
    })

    test('32. User cannot edit another booking', async () => {
      const response = await request(
        'PATCH',
        `/api/bookings/${bookingId}`,
        userToken,
        {
          title: 'Изменение чужой записи',
        },
      )

      expectStatus(response, 403)

      const saved = await db.booking.findUnique({
        where: { id: bookingId },
      })

      assert.ok(saved)
      assert.notEqual(saved.title, 'Изменение чужой записи')
    })

    test('33. User cannot delete another booking', async () => {
      const response = await request(
        'DELETE',
        `/api/bookings/${bookingId}`,
        userToken,
      )

      expectStatus(response, 403)

      const saved = await db.booking.findUnique({
        where: { id: bookingId },
      })

      assert.ok(saved)
    })

    test('34. Booking deletion removes database record', async () => {
      const created = await create(
        roomB,
        720,
        780,
        userToken,
      )

      expectStatus(created, 201)

      const id = created.json().id

      const response = await request(
        'DELETE',
        `/api/bookings/${id}`,
        userToken,
      )

      expectStatus(response, 204)

      const saved = await db.booking.findUnique({
        where: { id },
      })

      assert.equal(saved, null)
    })

    test('35. Deleted booking releases its interval', async () => {
      const created = await create(roomB, 840, 900)

      expectStatus(created, 201)

      const id = created.json().id

      const conflict = await create(roomB, 840, 900)

      expectStatus(conflict, 409)

      const removed = await request(
        'DELETE',
        `/api/bookings/${id}`,
        adminToken,
      )

      expectStatus(removed, 204)

      const replacement = await create(
        roomB,
        840,
        900,
        userToken,
      )

      expectStatus(replacement, 201)
    })

    test('36. Room with bookings cannot be deleted', async () => {
      const response = await request(
        'DELETE',
        `/api/rooms/${roomA}`,
        adminToken,
      )

      expectStatus(response, 409)

      const saved = await db.room.findUnique({
        where: { id: roomA },
      })

      assert.ok(saved)
    })

    test('37. Concurrent conflicting bookings', async () => {
      const start = 1080
      const end = 1140

      const results = await Promise.all([
        create(roomA, start, end, adminToken),
        create(roomA, start, end, userToken),
      ])

      const statuses = results
        .map((response) => response.statusCode)
        .sort((a, b) => a - b)

      assert.deepEqual(
        statuses,
        [201, 409],
        'Exactly one concurrent booking must succeed',
      )

      const count = await db.booking.count({
        where: {
          roomId: roomA,
          startAt: new Date(time(start)),
          endAt: new Date(time(end)),
        },
      })

      assert.equal(
        count,
        1,
        'Database must contain exactly one booking',
      )
    })
  },
)
