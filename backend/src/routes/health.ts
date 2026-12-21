import type { FastifyInstance } from 'fastify'
import { Type as T } from '@sinclair/typebox'
import { AppError } from '../utils/errors.js'
import { ProblemDetails } from '../types.js'

export async function healthRoutes(app: FastifyInstance) {
  app.get('/api/health', {
    schema: {
      tags: ['System'],
      summary: 'Проверка доступности сервера и базы данных',
      response: {
        200: T.Object({ ok: T.Boolean() }),
        503: ProblemDetails,
      },
    },
  }, async () => {
    try {
      await app.prisma.$queryRaw`SELECT 1`

      return { ok: true }
    } catch {
      throw new AppError(503, 'База данных недоступна')
    }
  })
}
