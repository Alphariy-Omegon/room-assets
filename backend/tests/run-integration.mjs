import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { resolve } from 'node:path'
import dotenv from 'dotenv'

const local = process.argv.includes('--local')

let databaseUrl

if (local) {
  const config = dotenv.parse(
    readFileSync(resolve('.env'), 'utf8'),
  )

  if (!config.DATABASE_URL) {
    throw new Error('DATABASE_URL is missing from backend/.env')
  }

  const url = new URL(config.DATABASE_URL)

  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    url.hostname !== '127.0.0.1' ||
    url.port !== '55432' ||
    url.pathname !== '/room_booking'
  ) {
    throw new Error(
      'Unexpected local database configuration. Tests cancelled.',
    )
  }

  url.pathname = '/room_booking_test'
  url.search = '?schema=public'

  databaseUrl = url.toString()
} else {
  databaseUrl = process.env.TEST_DATABASE_URL

  if (!databaseUrl) {
    throw new Error('TEST_DATABASE_URL is required.')
  }
}

const checked = new URL(databaseUrl)

if (
  !['postgres:', 'postgresql:'].includes(checked.protocol) ||
  !['127.0.0.1', 'localhost'].includes(checked.hostname) ||
  checked.pathname !== '/room_booking_test' ||
  !['5432', '55432'].includes(checked.port) ||
  (checked.searchParams.get('schema') ?? 'public') !== 'public'
) {
  throw new Error(
    'Only an isolated local room_booking_test database is allowed.',
  )
}

const env = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  TEST_DATABASE_URL: databaseUrl,
  ROOM_BOOKING_TEST: 'true',
  NODE_ENV: 'test',
  JWT_SECRET: randomBytes(48).toString('hex'),
  DEMO_ADMIN_PASSWORD: randomBytes(24).toString('hex'),
  DEMO_USER_PASSWORD: randomBytes(24).toString('hex'),
  CORS_ORIGIN: 'http://127.0.0.1:5173',
  HOST: '127.0.0.1',
  PORT: '3001',
}

function run(args) {
  const result = spawnSync(process.execPath, args, {
    env,
    stdio: 'inherit',
    cwd: process.cwd(),
  })

  if (result.error) throw result.error

  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

console.log('')
console.log('Test database: room_booking_test')
console.log(`Host: ${checked.hostname}:${checked.port}`)
console.log('Applying test database migrations...')
console.log('')

run([
  resolve('node_modules/prisma/build/index.js'),
  'migrate',
  'deploy',
  '--schema=prisma/schema.prisma',
])

console.log('')
console.log('Starting backend integration tests...')
console.log('')

run([
  '--import',
  'tsx',
  '--test',
  '--test-reporter=spec',
  'tests/booking.test.ts',
])
