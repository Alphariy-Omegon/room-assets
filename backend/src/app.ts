import Fastify, { type FastifyError } from 'fastify'
import helmet from '@fastify/helmet'
import cors from '@fastify/cors'
import rateLimit from '@fastify/rate-limit'
import swagger from '@fastify/swagger'

import { config } from './config.js'
import { Prisma } from './generated/prisma/client.js'
import prismaPlugin from './plugins/prisma.js'
import authPlugin from './plugins/auth.js'
import { AppError } from './utils/errors.js'
import { authRoutes } from './routes/auth.js'
import { roomRoutes } from './routes/rooms.js'
import { equipmentRoutes } from './routes/equipment.js'
import { bookingRoutes } from './routes/bookings.js'
import { healthRoutes } from './routes/health.js'

const titles: Record<number, string> = {
  400: 'Ошибка запроса',
  401: 'Необходима авторизация',
  403: 'Доступ запрещён',
  404: 'Не найдено',
  409: 'Конфликт данных',
  415: 'Неподдерживаемый формат данных',
  422: 'Ошибка проверки данных',
  429: 'Слишком много запросов',
  500: 'Внутренняя ошибка сервера',
  503: 'Сервис недоступен',
}

export async function buildApp(
  options: { logger?: boolean } = {},
) {
  const app = Fastify({
    logger: options.logger === false
      ? false
      : {
          level: 'info',
          redact: [
            'req.headers.authorization',
            'req.headers.cookie',
            'res.headers["set-cookie"]',
          ],
        },
    trustProxy: config.production ? (_address: string, hop: number) => hop < 1 : false,
    bodyLimit: 1024 * 1024,
    ajv: {
      customOptions: {
        removeAdditional: false,
        coerceTypes: true,
        useDefaults: true,
      },
    },
  })

  await app.register(helmet)

  await app.register(cors, {
    origin: [
      ...config.corsOrigins,
      ...(config.production
        ? []
        : [
            /^http:\/\/localhost(?::\d+)?$/,
            /^http:\/\/127\.0\.0\.1(?::\d+)?$/,
          ]),
    ],
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
  })

  await app.register(rateLimit, {
    max: 150,
    timeWindow: '1 minute',
    enableDraftSpec: true,
  })

  await app.register(swagger, {
    openapi: {
      openapi: '3.1.0',
      info: {
        title: 'Room Booking API',
        version: '1.0.0',
        description:
          'API управления аудиториями, оборудованием и бронированиями',
      },
      servers: [{ url: '/' }],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
      tags: [
        { name: 'Auth', description: 'Авторизация и профиль' },
        { name: 'Rooms', description: 'Аудитории' },
        { name: 'Equipment', description: 'Оборудование' },
        { name: 'Bookings', description: 'Бронирования' },
        { name: 'System', description: 'Состояние сервера' },
      ],
    },
  })

  await app.register(prismaPlugin)
  await app.register(authPlugin)

  app.setErrorHandler<FastifyError>((error, request, reply) => {
    let status = 500
    let detail = 'Произошла внутренняя ошибка сервера'

    if (error instanceof AppError) {
      status = error.statusCode
      detail = error.message
    } else if (
      error instanceof Prisma.PrismaClientKnownRequestError
    ) {
      if (error.code === 'P2002') {
        status = 409
        detail = 'Запись с такими данными уже существует'
      } else if (error.code === 'P2025') {
        status = 404
        detail = 'Запись не найдена'
      } else if (error.code === 'P2003') {
        status = 409
        detail = 'Запись связана с другими данными'
      } else if (error.code === 'P2034') {
        status = 409
        detail = 'Конфликт изменения данных. Повторите операцию.'
      }
    } else if (error.validation) {
      status = 400
      const first = error.validation[0]
      const path = first?.instancePath || ''
      const field = path.replaceAll('/', ' ').trim()

      detail = field
        ? `Проверьте значение поля: ${field}`
        : 'Проверьте правильность заполнения обязательных полей'
    } else if (
      typeof error.statusCode === 'number' &&
      error.statusCode >= 400 &&
      error.statusCode < 500
    ) {
      status = error.statusCode

      detail = status === 429
        ? 'Слишком много запросов. Повторите попытку позднее.'
        : titles[status] ?? 'Некорректный запрос'
    }

    if (status >= 500) {
      request.log.error({ err: error }, 'Request failed')
    }

    return reply
      .code(status)
      .type('application/problem+json')
      .send({
        type: 'about:blank',
        title: titles[status] ?? 'Ошибка',
        status,
        detail,
        instance: request.url,
      })
  })

  app.setNotFoundHandler((request, reply) => {
    return reply
      .code(404)
      .type('application/problem+json')
      .send({
        type: 'about:blank',
        title: 'Не найдено',
        status: 404,
        detail: 'Запрошенный маршрут не существует',
        instance: request.url,
      })
  })

  await app.register(healthRoutes)
  await app.register(authRoutes)
  await app.register(equipmentRoutes)
  await app.register(roomRoutes)
  await app.register(bookingRoutes)

  app.get('/openapi.json', {
    schema: { hide: true },
  }, async () => app.swagger())

  return app
}
