import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import type { FastifyInstance } from 'fastify'

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    $queryRaw: vi.fn(),
    $disconnect: vi.fn(),
    user: {
      findUnique: vi.fn(),
    },
  },
}))

vi.mock('../../src/plugins/prisma.js', () => {
  const prismaPlugin = Object.assign(
    async (instance: {
      decorate: (name: string, value: unknown) => void
    }) => {
      instance.decorate('prisma', prismaMock)
    },
    { [Symbol.for('skip-override')]: true },
  )

  return {
    default: prismaPlugin,
    prismaPlugin,
  }
})

describe('Fastify API via app.inject with mocked Prisma', () => {
  let app: FastifyInstance

  beforeAll(async () => {
    const { buildApp } = await import('../../src/app.js')
    app = await buildApp({ logger: false })
  })

  afterAll(async () => {
    await app.close()
  })

  beforeEach(() => {
    prismaMock.$queryRaw.mockReset()
    prismaMock.user.findUnique.mockReset()
  })

  it('returns success from health when the mocked database query succeeds', async () => {
    prismaMock.$queryRaw.mockResolvedValueOnce([])

    const response = await app.inject({
      method: 'GET',
      url: '/api/health',
    })

    expect(response.statusCode).toBe(200)
    expect(prismaMock.$queryRaw).toHaveBeenCalledTimes(1)
  })

  it('returns service unavailable when the mocked database query fails', async () => {
    prismaMock.$queryRaw.mockRejectedValueOnce(
      new Error('unit-test database failure'),
    )

    const response = await app.inject({
      method: 'GET',
      url: '/api/health',
    })

    expect(response.statusCode).toBe(503)
    expect(prismaMock.$queryRaw).toHaveBeenCalledTimes(1)
  })

  it('rejects a login request with an invalid body', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: {},
    })

    expect(response.statusCode).toBe(400)
    expect(response.headers['content-type']).toContain(
      'application/problem+json',
    )
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled()
  })

  it('rejects a request to the current-user endpoint without a token', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/me',
    })

    expect(response.statusCode).toBe(401)
    expect(response.headers['content-type']).toContain(
      'application/problem+json',
    )
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled()
  })

  it('returns a Problem Details response for an unknown API route', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/no-such-unit-test-route',
    })

    expect(response.statusCode).toBe(404)
    expect(response.headers['content-type']).toContain(
      'application/problem+json',
    )
  })
})