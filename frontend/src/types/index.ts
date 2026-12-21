export type Role = 'ADMIN' | 'USER'

export type RoomStatus =
  | 'available'
  | 'booked'
  | 'maintenance'

export type BookingStatus =
  | 'upcoming'
  | 'active'
  | 'completed'

export interface User {
  id: string
  name: string
  email: string
  role: Role
}

export interface LoginPayload {
  email: string
  password: string
}

export interface LoginResponse {
  token: string
  expiresIn: number
  user: User
}

export interface ProblemDetails {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  errorsText?: string
  message?: string
}

export interface Equipment {
  id: string
  key: string
  label: string
  roomsCount: number
}

export interface RoomEquipment {
  equipmentId: string
  key: string
  label: string
  quantity: number
}

export interface EquipmentInput {
  equipmentId: string
  quantity: number
}

export interface Room {
  id: string
  code: string
  name: string
  capacity: number
  description: string | null
  maintenance: boolean
  status: RoomStatus
  equipment: RoomEquipment[]
  createdAt: string
  updatedAt: string
}

export interface RoomDetails extends Room {
  upcomingBookings: Array<{
    id: string
    title: string
    startAt: string
    endAt: string
  }>
}

export interface RoomInput {
  code: string
  name: string
  capacity: number
  description?: string
  maintenance: boolean
  equipment: EquipmentInput[]
}

export interface RoomStats {
  total: number
  available: number
  booked: number
  maintenance: number
}

export interface RoomQuery {
  page?: number
  pageSize?: number
  q?: string
  status?: RoomStatus
  capacityMin?: number
  capacityMax?: number
  equipment?: string
  startAt?: string
  endAt?: string
}

export interface Booking {
  id: string
  title: string
  roomId: string
  userId: string
  startAt: string
  endAt: string
  participantsCount: number
  comment: string | null
  room: {
    id: string
    code: string
    name: string
    capacity: number
  }
  organizer: {
    id: string
    name: string
  }
  status: BookingStatus
  canEdit: boolean
  canDelete: boolean
  createdAt: string
  updatedAt: string
}

export interface BookingInput {
  title: string
  roomId: string
  startAt: string
  endAt: string
  participantsCount: number
  comment?: string
}

export interface BookingQuery {
  page?: number
  pageSize?: number
  q?: string
  roomId?: string
  dateFrom?: string
  dateTo?: string
  mine?: boolean
  status?: BookingStatus
}

export interface AvailabilityInput {
  roomId: string
  startAt: string
  endAt: string
  participantsCount?: number
  bookingId?: string
}

export interface AvailabilityResult {
  available: boolean
  reason: string | null
  conflict: {
    id: string
    startAt: string
    endAt: string
  } | null
}

export interface PageResult<T> {
  items: T[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}
