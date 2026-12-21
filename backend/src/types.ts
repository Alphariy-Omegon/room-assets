import { Type as T } from '@sinclair/typebox'
import type { FastifyInstance } from 'fastify'


export type App = FastifyInstance

export interface CurrentUser {
  id: string
  name: string
  email: string
  role: 'ADMIN' | 'USER'
}

export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
} as const

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: {
      sub: string
    }
    user: {
      sub: string
    }
  }
}

declare module 'fastify' {
  interface FastifyRequest {
    currentUser: CurrentUser | null
  }
}

export const ProblemDetails = T.Object({
  type: T.String(),
  title: T.String(),
  status: T.Integer(),
  detail: T.String(),
  instance: T.String(),
})

export const IdParams = T.Object({
  id: T.String({ minLength: 1, maxLength: 100 }),
})

export const PaginationFields = {
  page: T.Optional(T.Integer({
    minimum: 1,
    maximum: 100000,
    default: 1,
  })),
  pageSize: T.Optional(T.Integer({
    minimum: 1,
    maximum: 100,
    default: 10,
  })),
}

export const errorResponses = {
  400: ProblemDetails,
  401: ProblemDetails,
  403: ProblemDetails,
  404: ProblemDetails,
  409: ProblemDetails,
  422: ProblemDetails,
  429: ProblemDetails,
  500: ProblemDetails,
  503: ProblemDetails,
}

export const secured = {
  security: [{ bearerAuth: [] }],
}
