import type { FastifyInstance } from 'fastify'
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox'
import bcrypt from 'bcryptjs'
import {
  LoginBody,
  LoginResponse,
  ProfileBody,
  UserResponse,
} from '../schemas/auth.schema.js'
import {
  authenticate,
  currentUser,
} from '../plugins/auth.js'
import {
  publicUserSelect,
  errorResponses,
  secured,
} from '../types.js'
import {
  AppError,
  invalid,
  requiredText,
} from '../utils/errors.js'

export async function authRoutes(server: FastifyInstance) {
  const app = server.withTypeProvider<TypeBoxTypeProvider>()

  app.post('/api/auth/login', {
    config: {
      rateLimit: {
        max: 15,
        timeWindow: '1 minute',
      },
    },
    schema: {
      tags: ['Auth'],
      summary: 'Вход в систему',
      body: LoginBody,
      response: {
        200: LoginResponse,
        ...errorResponses,
      },
    },
  }, async request => {
    const email = request.body.email.trim().toLowerCase()

    const user = await app.prisma.user.findUnique({
      where: { email },
    })

    if (
      !user ||
      !(await bcrypt.compare(request.body.password, user.passwordHash))
    ) {
      throw new AppError(
        401,
        'Неверная электронная почта или пароль',
      )
    }

    const token = app.jwt.sign({
      sub: user.id,
    })

    return {
      token,
      expiresIn: 43200,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    }
  })

  app.get('/api/me', {
    preHandler: authenticate,
    schema: {
      ...secured,
      tags: ['Auth'],
      summary: 'Текущий пользователь',
      response: {
        200: UserResponse,
        ...errorResponses,
      },
    },
  }, async request => currentUser(request))

  app.patch('/api/me', {
    preHandler: authenticate,
    schema: {
      ...secured,
      tags: ['Auth'],
      summary: 'Изменение имени пользователя',
      body: ProfileBody,
      response: {
        200: UserResponse,
        ...errorResponses,
      },
    },
  }, async request => {
    const user = currentUser(request)
    const name = requiredText(request.body.name, 'Имя')

    if (name.length < 2) {
      invalid('Имя должно содержать минимум два символа')
    }

    return app.prisma.user.update({
      where: { id: user.id },
      data: { name },
      select: publicUserSelect,
    })
  })

  app.post('/api/auth/logout', {
    preHandler: authenticate,
    schema: {
      ...secured,
      tags: ['Auth'],
      summary: 'Выход из системы на текущем клиенте',
    },
  }, async (_request, reply) => {
    return reply.code(204).send()
  })
}
