import {
  Prisma,
  type PrismaClient,
} from '../generated/prisma/client.js'
import { conflict } from '../utils/errors.js'

export async function serializable<T>(
  prisma: PrismaClient,
  action: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      return await prisma.$transaction(action, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 5000,
        timeout: 10000,
      })
    } catch (error) {
      const retryable =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'

      if (!retryable) throw error

      if (attempt === 3) {
        conflict(
          'Данные были изменены другим пользователем. Повторите операцию.',
        )
      }
    }
  }

  return conflict('Не удалось завершить операцию')
}
