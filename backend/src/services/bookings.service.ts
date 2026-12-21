import {
  Prisma,
  type PrismaClient,
} from '../generated/prisma/client.js'
import type { CurrentUser } from '../types.js'
import type {
  AvailabilityInput,
  BookingFilters,
  BookingInput,
  BookingUpdate,
} from '../schemas/booking.schema.js'
import {
  bookingStatus,
  parseDate,
  validateInterval,
} from '../utils/date.js'
import {
  invalid,
  notFound,
  conflict,
  forbidden,
  requiredText,
} from '../utils/errors.js'
import { serializable } from './transaction.js'

type Db = Prisma.TransactionClient

const bookingInclude = {
  room: {
    select: {
      id: true,
      code: true,
      name: true,
      capacity: true,
    },
  },
  user: {
    select: {
      id: true,
      name: true,
    },
  },
} satisfies Prisma.BookingInclude

type BookingRecord = Prisma.BookingGetPayload<{
  include: typeof bookingInclude
}>

function mapBooking(
  booking: BookingRecord,
  actor: CurrentUser,
  now = new Date(),
) {
  const ownsBooking =
    booking.userId === actor.id || actor.role === 'ADMIN'

  return {
    id: booking.id,
    title: booking.title,
    roomId: booking.roomId,
    userId: booking.userId,
    startAt: booking.startAt,
    endAt: booking.endAt,
    participantsCount: booking.participantsCount,
    comment: ownsBooking ? booking.comment ?? '' : '',
    room: booking.room,
    organizer: booking.user,
    status: bookingStatus(
      booking.startAt,
      booking.endAt,
      now,
    ),
    canEdit: ownsBooking && booking.endAt > now,
    canDelete: ownsBooking,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
  }
}

function requireOwner(
  actor: CurrentUser,
  userId: string,
): void {
  if (actor.role !== 'ADMIN' && actor.id !== userId) {
    forbidden('Можно изменять только собственные бронирования')
  }
}

export function intervalWhere(
  roomId: string,
  startAt: Date,
  endAt: Date,
  excludeId?: string,
): Prisma.BookingWhereInput {
  return {
    roomId,
    startAt: { lt: endAt },
    endAt: { gt: startAt },
    ...(excludeId ? { id: { not: excludeId } } : {}),
  }
}

async function inspectAvailability(
  db: Db,
  roomId: string,
  startAt: Date,
  endAt: Date,
  participantsCount: number,
  excludeId?: string,
) {
  validateInterval(startAt, endAt)

  const room = await db.room.findUnique({
    where: { id: roomId },
  })

  if (!room) notFound('Аудитория не найдена')

  if (room.maintenance) {
    return {
      available: false,
      reason: 'Аудитория находится на обслуживании',
      conflict: null,
    }
  }

  if (participantsCount > room.capacity) {
    return {
      available: false,
      reason: `Вместимость аудитории — ${room.capacity} человек`,
      conflict: null,
    }
  }

  const existing = await db.booking.findFirst({
    where: intervalWhere(
      roomId,
      startAt,
      endAt,
      excludeId,
    ),
    select: {
      id: true,
      startAt: true,
      endAt: true,
    },
    orderBy: {
      startAt: 'asc',
    },
  })

  if (existing) {
    return {
      available: false,
      reason: `Аудитория ${room.code} уже забронирована на выбранное время`,
      conflict: existing,
    }
  }

  return {
    available: true,
    reason: null,
    conflict: null,
  }
}

export async function checkAvailability(
  prisma: PrismaClient,
  input: AvailabilityInput,
  actor: CurrentUser,
) {
  const startAt = parseDate(input.startAt)
  const endAt = parseDate(input.endAt)

  if (input.bookingId) {
    const booking = await prisma.booking.findUnique({
      where: { id: input.bookingId },
    })

    if (!booking) notFound('Бронирование не найдено')

    requireOwner(actor, booking.userId)
  }

  return inspectAvailability(
    prisma,
    input.roomId,
    startAt,
    endAt,
    input.participantsCount ?? 1,
    input.bookingId,
  )
}

export async function listBookings(
  prisma: PrismaClient,
  filters: BookingFilters,
  actor: CurrentUser,
) {
  const now = new Date()
  const page = filters.page ?? 1
  const pageSize = filters.pageSize ?? 10

  const conditions: Prisma.BookingWhereInput[] = []

  if (filters.mine) {
    conditions.push({ userId: actor.id })
  }

  if (filters.roomId) {
    conditions.push({ roomId: filters.roomId })
  }

  if (filters.q?.trim()) {
    const q = filters.q.trim()

    conditions.push({
      OR: [
        {
          title: {
            contains: q,
            mode: 'insensitive',
          },
        },
        {
          user: {
            name: {
              contains: q,
              mode: 'insensitive',
            },
          },
        },
        {
          room: {
            code: {
              contains: q,
              mode: 'insensitive',
            },
          },
        },
      ],
    })
  }

  const dateFrom = filters.dateFrom
    ? parseDate(filters.dateFrom)
    : undefined

  const dateTo = filters.dateTo
    ? parseDate(filters.dateTo)
    : undefined

  if (dateFrom && dateTo) {
    validateInterval(dateFrom, dateTo)
  }

  if (dateFrom) {
    conditions.push({
      endAt: { gt: dateFrom },
    })
  }

  if (dateTo) {
    conditions.push({
      startAt: { lt: dateTo },
    })
  }

  if (filters.status === 'upcoming') {
    conditions.push({
      startAt: { gt: now },
    })
  }

  if (filters.status === 'active') {
    conditions.push({
      startAt: { lte: now },
      endAt: { gt: now },
    })
  }

  if (filters.status === 'completed') {
    conditions.push({
      endAt: { lte: now },
    })
  }

  const where: Prisma.BookingWhereInput = {
    AND: conditions,
  }

  const [items, total] = await prisma.$transaction([
    prisma.booking.findMany({
      where,
      include: bookingInclude,
      orderBy: [
        {
          startAt: filters.status === 'completed'
            ? 'desc'
            : 'asc',
        },
        { id: 'asc' },
      ],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.booking.count({ where }),
  ])

  return {
    items: items.map(item => mapBooking(item, actor, now)),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  }
}

export async function getBooking(
  prisma: PrismaClient,
  id: string,
  actor: CurrentUser,
) {
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: bookingInclude,
  })

  if (!booking) notFound('Бронирование не найдено')

  return mapBooking(booking, actor)
}

export async function createBooking(
  prisma: PrismaClient,
  input: BookingInput,
  actor: CurrentUser,
) {
  const title = requiredText(input.title, 'Название')
  const startAt = parseDate(input.startAt)
  const endAt = parseDate(input.endAt)

  if (title.length < 2) {
    invalid('Название мероприятия слишком короткое')
  }

  validateInterval(startAt, endAt)

  if (startAt < new Date()) {
    invalid('Нельзя создать бронирование в прошлом')
  }

  return serializable(prisma, async tx => {
    const availability = await inspectAvailability(
      tx,
      input.roomId,
      startAt,
      endAt,
      input.participantsCount,
    )

    if (!availability.available) {
      if (availability.conflict) {
        conflict(availability.reason ?? 'Конфликт бронирования')
      }

      invalid(availability.reason ?? 'Аудитория недоступна')
    }

    const booking = await tx.booking.create({
      data: {
        title,
        roomId: input.roomId,
        userId: actor.id,
        startAt,
        endAt,
        participantsCount: input.participantsCount,
        comment: input.comment?.trim() || null,
      },
      include: bookingInclude,
    })

    return mapBooking(booking, actor)
  })
}

export async function updateBooking(
  prisma: PrismaClient,
  id: string,
  input: BookingUpdate,
  actor: CurrentUser,
) {
  return serializable(prisma, async tx => {
    const previous = await tx.booking.findUnique({
      where: { id },
    })

    if (!previous) notFound('Бронирование не найдено')

    requireOwner(actor, previous.userId)

    const now = new Date()

    if (previous.endAt <= now) {
      invalid('Нельзя редактировать завершённое бронирование')
    }

    const title = input.title === undefined
      ? previous.title
      : requiredText(input.title, 'Название')

    if (title.length < 2) {
      invalid('Название мероприятия слишком короткое')
    }

    const roomId = input.roomId ?? previous.roomId

    const startAt = input.startAt
      ? parseDate(input.startAt)
      : previous.startAt

    const endAt = input.endAt
      ? parseDate(input.endAt)
      : previous.endAt

    const participantsCount =
      input.participantsCount ?? previous.participantsCount

    validateInterval(startAt, endAt)

    if (
      startAt < now &&
      startAt.getTime() !== previous.startAt.getTime()
    ) {
      invalid('Нельзя перенести начало бронирования в прошлое')
    }

    if (endAt <= now) {
      invalid('Время окончания должно быть в будущем')
    }

    const availability = await inspectAvailability(
      tx,
      roomId,
      startAt,
      endAt,
      participantsCount,
      id,
    )

    if (!availability.available) {
      if (availability.conflict) {
        conflict(availability.reason ?? 'Конфликт бронирования')
      }

      invalid(availability.reason ?? 'Аудитория недоступна')
    }

    const booking = await tx.booking.update({
      where: { id },
      data: {
        title,
        roomId,
        startAt,
        endAt,
        participantsCount,
        comment: input.comment === undefined
          ? undefined
          : input.comment.trim() || null,
      },
      include: bookingInclude,
    })

    return mapBooking(booking, actor)
  })
}

export async function deleteBooking(
  prisma: PrismaClient,
  id: string,
  actor: CurrentUser,
) {
  return serializable(prisma, async tx => {
    const booking = await tx.booking.findUnique({
      where: { id },
    })

    if (!booking) notFound('Бронирование не найдено')

    requireOwner(actor, booking.userId)

    await tx.booking.delete({
      where: { id },
    })
  })
}
