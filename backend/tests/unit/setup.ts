process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'vitest-only-not-a-real-secret-room-booking-1234567890'
process.env.DATABASE_URL =
  'postgresql://vitest:vitest@127.0.0.1:5432/room_booking_unit'