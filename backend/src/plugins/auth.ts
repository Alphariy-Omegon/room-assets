import fp from 'fastify-plugin'
import jwt from '@fastify/jwt'
import type { FastifyRequest } from 'fastify'
import { config } from '../config.js'
import { AppError, forbidden } from '../utils/errors.js'
import { publicUserSelect } from '../types.js'
import type { CurrentUser } from '../types.js'

export default fp(async app => {
  await app.register(jwt, {
    secret: config.jwtSecret,
    sign: {
      expiresIn: '12h',
    },
  })

  app.decorateRequest('currentUser', null)
})

export async function authenticate(
  request: FastifyRequest,
): Promise<void> {
  try {
    await request.jwtVerify()
  } catch {
    throw new AppError(
      401,
      'Необходимо войти в систему или повторить вход',
    )
  }

  const user = await request.server.prisma.user.findUnique({
    where: { id: request.user.sub },
    select: publicUserSelect,
  })

  if (!user) {
    throw new AppError(401, 'Пользователь не найден')
  }

  request.currentUser = user
}

export function currentUser(
  request: FastifyRequest,
): CurrentUser {
  if (!request.currentUser) {
    throw new AppError(401, 'Необходима авторизация')
  }

  return request.currentUser
}

export async function adminOnly(
  request: FastifyRequest,
): Promise<void> {
  await authenticate(request)

  if (currentUser(request).role !== 'ADMIN') {
    forbidden()
  }
}
