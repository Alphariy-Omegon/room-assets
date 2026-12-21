import type { FastifyInstance } from 'fastify'
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox'
import { randomUUID } from 'node:crypto'
import { authenticate, adminOnly } from '../plugins/auth.js'
import { EquipmentBody } from '../schemas/room.schema.js'
import { IdParams, secured } from '../types.js'
import {
  conflict,
  invalid,
  requiredText,
} from '../utils/errors.js'

export async function equipmentRoutes(server: FastifyInstance) {
  const app = server.withTypeProvider<TypeBoxTypeProvider>()

  app.get('/api/equipment', {
    preHandler: authenticate,
    schema: {
      ...secured,
      tags: ['Equipment'],
      summary: 'Справочник оборудования',
    },
  }, async () => {
    const items = await app.prisma.equipment.findMany({
      orderBy: { label: 'asc' },
      include: {
        _count: {
          select: { rooms: true },
        },
      },
    })

    return items.map(item => ({
      id: item.id,
      key: item.key,
      label: item.label,
      roomsCount: item._count.rooms,
    }))
  })

  app.post('/api/equipment', {
    preHandler: adminOnly,
    schema: {
      ...secured,
      tags: ['Equipment'],
      summary: 'Добавление оборудования в справочник',
      body: EquipmentBody,
    },
  }, async (request, reply) => {
    const label = requiredText(request.body.label, 'Название')

    if (label.length < 2) {
      invalid('Название слишком короткое')
    }

    const existing = await app.prisma.equipment.findFirst({
      where: {
        label: {
          equals: label,
          mode: 'insensitive',
        },
      },
    })

    if (existing) {
      conflict('Оборудование с таким названием уже существует')
    }

    const item = await app.prisma.equipment.create({
      data: {
        label,
        key: `custom-${randomUUID()}`,
      },
    })

    return reply.code(201).send(item)
  })

  app.patch('/api/equipment/:id', {
    preHandler: adminOnly,
    schema: {
      ...secured,
      tags: ['Equipment'],
      summary: 'Изменение названия оборудования',
      params: IdParams,
      body: EquipmentBody,
    },
  }, async request => {
    const label = requiredText(request.body.label, 'Название')

    if (label.length < 2) {
      invalid('Название слишком короткое')
    }

    const duplicate = await app.prisma.equipment.findFirst({
      where: {
        id: { not: request.params.id },
        label: {
          equals: label,
          mode: 'insensitive',
        },
      },
    })

    if (duplicate) {
      conflict('Оборудование с таким названием уже существует')
    }

    return app.prisma.equipment.update({
      where: { id: request.params.id },
      data: { label },
    })
  })

  app.delete('/api/equipment/:id', {
    preHandler: adminOnly,
    schema: {
      ...secured,
      tags: ['Equipment'],
      summary: 'Удаление оборудования из справочника',
      params: IdParams,
    },
  }, async (request, reply) => {
    const count = await app.prisma.roomEquipment.count({
      where: { equipmentId: request.params.id },
    })

    if (count > 0) {
      conflict(
        'Оборудование используется в аудиториях. Сначала уберите его из аудиторий.',
      )
    }

    await app.prisma.equipment.delete({
      where: { id: request.params.id },
    })

    return reply.code(204).send()
  })
}
