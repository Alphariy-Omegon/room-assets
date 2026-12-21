import { Type as T, type Static } from '@sinclair/typebox'
import { PaginationFields } from '../types.js'

export const BookingBody = T.Object({
  title: T.String({
    minLength: 2,
    maxLength: 200,
  }),
  roomId: T.String({
    minLength: 1,
    maxLength: 100,
  }),
  startAt: T.String({ format: 'date-time' }),
  endAt: T.String({ format: 'date-time' }),
  participantsCount: T.Integer({
    minimum: 1,
    maximum: 10000,
  }),
  comment: T.Optional(T.String({
    maxLength: 2000,
  })),
}, { additionalProperties: false })

export const BookingUpdateBody = T.Partial(BookingBody, {
  minProperties: 1,
  additionalProperties: false,
})

export const BookingQuery = T.Object({
  ...PaginationFields,
  q: T.Optional(T.String({ maxLength: 200 })),
  roomId: T.Optional(T.String({ maxLength: 100 })),
  dateFrom: T.Optional(T.String({ format: 'date-time' })),
  dateTo: T.Optional(T.String({ format: 'date-time' })),
  mine: T.Optional(T.Boolean()),
  status: T.Optional(T.Union([
    T.Literal('upcoming'),
    T.Literal('active'),
    T.Literal('completed'),
  ])),
})

export const AvailabilityBody = T.Object({
  roomId: T.String({ minLength: 1, maxLength: 100 }),
  startAt: T.String({ format: 'date-time' }),
  endAt: T.String({ format: 'date-time' }),
  bookingId: T.Optional(T.String({ maxLength: 100 })),
  participantsCount: T.Optional(T.Integer({
    minimum: 1,
    maximum: 10000,
  })),
}, { additionalProperties: false })

export type BookingInput = Static<typeof BookingBody>
export type BookingUpdate = Static<typeof BookingUpdateBody>
export type BookingFilters = Static<typeof BookingQuery>
export type AvailabilityInput = Static<typeof AvailabilityBody>
