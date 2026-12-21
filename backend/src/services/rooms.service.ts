import {
  Prisma,
  type PrismaClient,
} from '../generated/prisma/client.js'
import type {
  RoomFilters,
  RoomInput,
  RoomUpdate,
} from '../schemas/room.schema.js'
import {
  invalid,
  notFound,
  conflict,
  requiredText,
} from '../utils/errors.js'
import { parseDate, validateInterval } from '../utils/date.js'
import { serializable } from './transaction.js'

type Db = Prisma.TransactionClient

function roomInclude(
  occupied: Prisma.BookingWhereInput,
) {
  return {
    equipment: {
      include: {
        equipment: true,
      },
    },
    bookings: {
      where: occupied,
      select: { id: true },
      take: 1,
    },
  } satisfies Prisma.RoomInclude
}

type RoomRecord = Prisma.RoomGetPayload<{
  include: ReturnType<typeof roomInclude>
}>

function mapRoom(room: RoomRecord) {
  return {
    id: room.id,
    code: room.code,
    name: room.name,
    capacity: room.capacity,
    description: room.description ?? '',
    maintenance: room.maintenance,
    status: room.maintenance
      ? 'maintenance'
      : room.bookings.length > 0
        ? 'booked'
        : 'available',
    equipment: room.equipment
      .map(item => ({
        equipmentId: item.equipmentId,
        key: item.equipment.key,
        label: item.equipment.label,
        quantity: item.quantity,
      }))
      .sort((a, b) => a.label.localeCompare(b.label, 'ru')),
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
  }
}

function occupiedNow(now: Date): Prisma.BookingWhereInput {
  return {
    startAt: { lte: now },
    endAt: { gt: now },
  }
}

async function validateEquipment(
  db: Db,
  equipment: NonNullable<RoomInput['equipment']>,
) {
  const ids = equipment.map(item => item.equipmentId)

  if (new Set(ids).size !== ids.length) {
    invalid('Оборудование не должно повторяться')
  }

  const count = await db.equipment.count({
    where: { id: { in: ids } },
  })

  if (count !== ids.length) {
    invalid('Один из видов оборудования не найден')
  }
}

export async function listRooms(
  prisma: PrismaClient,
  filters: RoomFilters,
) {
  const page = filters.page ?? 1
  const pageSize = filters.pageSize ?? 10
  const now = new Date()

  if (
    filters.capacityMin !== undefined &&
    filters.capacityMax !== undefined &&
    filters.capacityMin > filters.capacityMax
  ) {
    invalid('Минимальная вместимость больше максимальной')
  }

  const conditions: Prisma.RoomWhereInput[] = []

  if (filters.q?.trim()) {
    const q = filters.q.trim()

    conditions.push({
      OR: [
        { code: { contains: q, mode: 'insensitive' } },
        { name: { contains: q, mode: 'insensitive' } },
      ],
    })
  }

  conditions.push({
    capacity: {
      gte: filters.capacityMin,
      lte: filters.capacityMax,
    },
  })

  if (filters.equipment) {
    const ids = filters.equipment
      .split(',')
      .map(value => value.trim())
      .filter(Boolean)

    if (ids.length > 100) {
      invalid('Выбрано слишком много видов оборудования')
    }

    for (const equipmentId of ids) {
      conditions.push({
        equipment: {
          some: { equipmentId },
        },
      })
    }
  }

  const occupied = occupiedNow(now)

  if (filters.status === 'maintenance') {
    conditions.push({ maintenance: true })
  }

  if (filters.status === 'booked') {
    conditions.push({
      maintenance: false,
      bookings: { some: occupied },
    })
  }

  if (filters.status === 'available') {
    conditions.push({
      maintenance: false,
      bookings: { none: occupied },
    })
  }

  if (Boolean(filters.startAt) !== Boolean(filters.endAt)) {
    invalid('Укажите начало и окончание интервала')
  }

  if (filters.startAt && filters.endAt) {
    const startAt = parseDate(filters.startAt)
    const endAt = parseDate(filters.endAt)

    validateInterval(startAt, endAt)

    conditions.push({
      maintenance: false,
      bookings: {
        none: {
          startAt: { lt: endAt },
          endAt: { gt: startAt },
        },
      },
    })
  }

  const where: Prisma.RoomWhereInput = {
    AND: conditions,
  }

  const [items, total] = await prisma.$transaction([
    prisma.room.findMany({
      where,
      include: roomInclude(occupied),
      orderBy: [{ code: 'asc' }, { id: 'asc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.room.count({ where }),
  ])

  return {
    items: items.map(mapRoom),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  }
}

export async function roomStatistics(prisma: PrismaClient) {
  const now = new Date()

  const [total, maintenance, booked] = await prisma.$transaction([
    prisma.room.count(),
    prisma.room.count({
      where: { maintenance: true },
    }),
    prisma.room.count({
      where: {
        maintenance: false,
        bookings: {
          some: occupiedNow(now),
        },
      },
    }),
  ], {
    isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
  })

  return {
    total,
    available: total - maintenance - booked,
    booked,
    maintenance,
  }
}

export async function getRoom(
  prisma: PrismaClient,
  id: string,
) {
  const now = new Date()

  const room = await prisma.room.findUnique({
    where: { id },
    include: roomInclude(occupiedNow(now)),
  })

  if (!room) notFound('Аудитория не найдена')

  const upcomingBookings = await prisma.booking.findMany({
    where: {
      roomId: id,
      endAt: { gt: now },
    },
    select: {
      id: true,
      title: true,
      startAt: true,
      endAt: true,
    },
    orderBy: { startAt: 'asc' },
    take: 10,
  })

  return {
    ...mapRoom(room),
    upcomingBookings,
  }
}

export async function createRoom(
  prisma: PrismaClient,
  input: RoomInput,
) {
  const code = requiredText(input.code, 'Номер').toUpperCase()
  const name = requiredText(input.name, 'Название')
  const equipment = input.equipment ?? []

  if (name.length < 2) {
    invalid('Название аудитории слишком короткое')
  }

  return serializable(prisma, async tx => {
    await validateEquipment(tx, equipment)

    const room = await tx.room.create({
      data: {
        code,
        name,
        capacity: input.capacity,
        maintenance: input.maintenance ?? false,
        description: input.description?.trim() || null,
        equipment: {
          create: equipment.map(item => ({
            equipmentId: item.equipmentId,
            quantity: item.quantity,
          })),
        },
      },
      include: roomInclude(occupiedNow(new Date())),
    })

    return mapRoom(room)
  })
}

export async function updateRoom(
  prisma: PrismaClient,
  id: string,
  input: RoomUpdate,
) {
  return serializable(prisma, async tx => {
    const previous = await tx.room.findUnique({
      where: { id },
    })

    if (!previous) notFound('Аудитория не найдена')

    if (input.equipment !== undefined) {
      await validateEquipment(tx, input.equipment)
    }

    if (input.maintenance === true && !previous.maintenance) {
      const booking = await tx.booking.findFirst({
        where: {
          roomId: id,
          endAt: { gt: new Date() },
        },
      })

      if (booking) {
        conflict(
          'В аудитории есть текущие или предстоящие бронирования',
        )
      }
    }

    if (
      input.capacity !== undefined &&
      input.capacity < previous.capacity
    ) {
      const booking = await tx.booking.findFirst({
        where: {
          roomId: id,
          endAt: { gt: new Date() },
          participantsCount: { gt: input.capacity },
        },
      })

      if (booking) {
        conflict(
          'Новая вместимость меньше числа участников существующего бронирования',
        )
      }
    }

    const code = input.code === undefined
      ? undefined
      : requiredText(input.code, 'Номер').toUpperCase()

    const name = input.name === undefined
      ? undefined
      : requiredText(input.name, 'Название')

    if (name !== undefined && name.length < 2) {
      invalid('Название аудитории слишком короткое')
    }

    const room = await tx.room.update({
      where: { id },
      data: {
        code,
        name,
        capacity: input.capacity,
        maintenance: input.maintenance,
        description: input.description === undefined
          ? undefined
          : input.description.trim() || null,
        equipment: input.equipment === undefined
          ? undefined
          : {
              deleteMany: {},
              create: input.equipment.map(item => ({
                equipmentId: item.equipmentId,
                quantity: item.quantity,
              })),
            },
      },
      include: roomInclude(occupiedNow(new Date())),
    })

    return mapRoom(room)
  })
}

export async function deleteRoom(
  prisma: PrismaClient,
  id: string,
) {
  return serializable(prisma, async tx => {
    const count = await tx.booking.count({
      where: { roomId: id },
    })

    if (count > 0) {
      conflict(
        'Нельзя удалить аудиторию, пока с ней связаны бронирования',
      )
    }

    await tx.room.delete({
      where: { id },
    })
  })
}
