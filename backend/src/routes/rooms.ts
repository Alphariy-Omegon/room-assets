import type { FastifyInstance } from 'fastify'
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox'
import { authenticate, adminOnly } from '../plugins/auth.js'
import {
  RoomBody,
  RoomUpdateBody,
  RoomQuery,
} from '../schemas/room.schema.js'
import { IdParams, secured } from '../types.js'
import {
  listRooms,
  roomStatistics,
  getRoom,
  createRoom,
  updateRoom,
  deleteRoom,
} from '../services/rooms.service.js'

export async function roomRoutes(server: FastifyInstance) {
  const app = server.withTypeProvider<TypeBoxTypeProvider>()

  app.get('/api/rooms', {
    preHandler: authenticate,
    schema: {
      ...secured,
      tags: ['Rooms'],
      summary: 'Каталог аудиторий с поиском и фильтрацией',
      querystring: RoomQuery,
    },
  }, async request => {
    return listRooms(app.prisma, request.query)
  })

  app.get('/api/rooms/stats', {
    preHandler: authenticate,
    schema: {
      ...secured,
      tags: ['Rooms'],
      summary: 'Статистика аудиторий',
    },
  }, async () => {
    return roomStatistics(app.prisma)
  })

  app.get('/api/rooms/:id', {
    preHandler: authenticate,
    schema: {
      ...secured,
      tags: ['Rooms'],
      summary: 'Карточка аудитории',
      params: IdParams,
    },
  }, async request => {
    return getRoom(app.prisma, request.params.id)
  })

  app.post('/api/rooms', {
    preHandler: adminOnly,
    schema: {
      ...secured,
      tags: ['Rooms'],
      summary: 'Создание аудитории',
      body: RoomBody,
    },
  }, async (request, reply) => {
    const room = await createRoom(app.prisma, request.body)

    return reply.code(201).send(room)
  })

  app.patch('/api/rooms/:id', {
    preHandler: adminOnly,
    schema: {
      ...secured,
      tags: ['Rooms'],
      summary: 'Редактирование аудитории',
      params: IdParams,
      body: RoomUpdateBody,
    },
  }, async request => {
    return updateRoom(
      app.prisma,
      request.params.id,
      request.body,
    )
  })

  app.delete('/api/rooms/:id', {
    preHandler: adminOnly,
    schema: {
      ...secured,
      tags: ['Rooms'],
      summary: 'Удаление аудитории',
      params: IdParams,
    },
  }, async (request, reply) => {
    await deleteRoom(app.prisma, request.params.id)

    return reply.code(204).send()
  })
}
