import 'dotenv/config'

const secret = process.env.JWT_SECRET

if (!secret || secret.length < 32) {
  throw new Error('JWT_SECRET must contain at least 32 characters')
}

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required')
}

export const config = {
  host: process.env.HOST ?? '0.0.0.0',
  port: Number(process.env.PORT ?? 3000),
  production: process.env.NODE_ENV === 'production',
  jwtSecret: secret,
  corsOrigins: (process.env.CORS_ORIGIN ?? '')
    .split(',')
    .map(value => value.trim())
    .filter(Boolean),
}
