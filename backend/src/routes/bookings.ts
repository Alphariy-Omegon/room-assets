import type { FastifyInstance } from 'fastify'
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox'
import { authenticate, currentUser } from '../plugins/auth.js'
import {
  BookingBody,
  BookingUpdateBody,
  BookingQuery,
  AvailabilityBody,
} from '../schemas/booking.schema.js'
import { IdParams, secured } from '../types.js'
import {
  checkAvailability,
  listBookings,
  getBooking,
  createBooking,
  updateBooking,
  deleteBooking,
} from '../services/bookings.service.js'

export async function bookingRoutes(server: FastifyInstance) {
  const app = server.withTypeProvider<TypeBoxTypeProvider>()

  app.post('/api/availability/check', {
    preHandler: authenticate,
    schema: {
      ...secured,
      tags: ['Bookings'],
      summary: 'Проверка доступности аудитории',
      body: AvailabilityBody,
    },
  }, async request => {
    return checkAvailability(
      app.prisma,
      request.body,
      currentUser(request),
    )
  })

  app.get('/api/bookings', {
    preHandler: authenticate,
    schema: {
      ...secured,
      tags: ['Bookings'],
      summary: 'Список бронирований',
      querystring: BookingQuery,
    },
  }, async request => {
    return listBookings(
      app.prisma,
      request.query,
      currentUser(request),
    )
  })

  app.get('/api/bookings/:id', {
    preHandler: authenticate,
    schema: {
      ...secured,
      tags: ['Bookings'],
      summary: 'Информация о бронировании',
      params: IdParams,
    },
  }, async request => {
    return getBooking(
      app.prisma,
      request.params.id,
      currentUser(request),
    )
  })

  app.post('/api/bookings', {
    preHandler: authenticate,
    schema: {
      ...secured,
      tags: ['Bookings'],
      summary: 'Создание бронирования',
      body: BookingBody,
    },
  }, async (request, reply) => {
    const booking = await createBooking(
      app.prisma,
      request.body,
      currentUser(request),
    )

    return reply.code(201).send(booking)
  })

  app.patch('/api/bookings/:id', {
    preHandler: authenticate,
    schema: {
      ...secured,
      tags: ['Bookings'],
      summary: 'Изменение бронирования',
      params: IdParams,
      body: BookingUpdateBody,
    },
  }, async request => {
    return updateBooking(
      app.prisma,
      request.params.id,
      request.body,
      currentUser(request),
    )
  })

  app.delete('/api/bookings/:id', {
    preHandler: authenticate,
    schema: {
      ...secured,
      tags: ['Bookings'],
      summary: 'Удаление бронирования',
      params: IdParams,
    },
  }, async (request, reply) => {
    await deleteBooking(
      app.prisma,
      request.params.id,
      currentUser(request),
    )

    return reply.code(204).send()
  })
}
