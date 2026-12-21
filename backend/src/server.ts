import { buildApp } from './app.js'
import { config } from './config.js'

async function main() {
  const app = await buildApp()

  let closing = false

  async function shutdown(
    reason: string,
    error?: unknown,
  ) {
    if (closing) return

    closing = true

    if (error) {
      app.log.fatal({ err: error }, reason)
    } else {
      app.log.info(reason)
    }

    try {
      await app.close()
    } finally {
      process.exit(error ? 1 : 0)
    }
  }

  process.once('SIGINT', () => {
    void shutdown('SIGINT')
  })

  process.once('SIGTERM', () => {
    void shutdown('SIGTERM')
  })

  process.once('unhandledRejection', error => {
    void shutdown('Unhandled rejection', error)
  })

  process.once('uncaughtException', error => {
    void shutdown('Uncaught exception', error)
  })

  await app.listen({
    port: config.port,
    host: config.host,
  })
}

main().catch(error => {
  console.error('Failed to start Room Booking backend:', error)
  process.exit(1)
})
