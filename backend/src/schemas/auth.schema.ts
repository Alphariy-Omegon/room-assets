import { Type as T } from '@sinclair/typebox'

export const LoginBody = T.Object({
  email: T.String({
    format: 'email',
    maxLength: 254,
  }),
  password: T.String({
    minLength: 1,
    maxLength: 100,
  }),
}, { additionalProperties: false })

export const ProfileBody = T.Object({
  name: T.String({
    minLength: 2,
    maxLength: 100,
  }),
}, { additionalProperties: false })

export const UserResponse = T.Object({
  id: T.String(),
  name: T.String(),
  email: T.String(),
  role: T.Union([
    T.Literal('ADMIN'),
    T.Literal('USER'),
  ]),
})

export const LoginResponse = T.Object({
  token: T.String(),
  expiresIn: T.Integer(),
  user: UserResponse,
})
