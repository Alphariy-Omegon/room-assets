import { Type as T, type Static } from '@sinclair/typebox'
import { PaginationFields } from '../types.js'

export const RoomEquipmentBody = T.Object({
  equipmentId: T.String({
    minLength: 1,
    maxLength: 100,
  }),
  quantity: T.Integer({
    minimum: 1,
    maximum: 10000,
  }),
}, { additionalProperties: false })

export const RoomBody = T.Object({
  code: T.String({
    minLength: 1,
    maxLength: 30,
  }),
  name: T.String({
    minLength: 2,
    maxLength: 150,
  }),
  capacity: T.Integer({
    minimum: 1,
    maximum: 10000,
  }),
  description: T.Optional(T.String({
    maxLength: 2000,
  })),
  maintenance: T.Optional(T.Boolean()),
  equipment: T.Optional(T.Array(RoomEquipmentBody, {
    maxItems: 100,
  })),
}, { additionalProperties: false })

export const RoomUpdateBody = T.Partial(RoomBody, {
  minProperties: 1,
  additionalProperties: false,
})

export const RoomQuery = T.Object({
  ...PaginationFields,
  q: T.Optional(T.String({ maxLength: 150 })),
  status: T.Optional(T.Union([
    T.Literal('available'),
    T.Literal('booked'),
    T.Literal('maintenance'),
  ])),
  capacityMin: T.Optional(T.Integer({ minimum: 0 })),
  capacityMax: T.Optional(T.Integer({ minimum: 0 })),
  equipment: T.Optional(T.String({ maxLength: 4000 })),
  startAt: T.Optional(T.String({ format: 'date-time' })),
  endAt: T.Optional(T.String({ format: 'date-time' })),
})

export const EquipmentBody = T.Object({
  label: T.String({
    minLength: 2,
    maxLength: 100,
  }),
}, { additionalProperties: false })

export type RoomInput = Static<typeof RoomBody>
export type RoomUpdate = Static<typeof RoomUpdateBody>
export type RoomFilters = Static<typeof RoomQuery>
