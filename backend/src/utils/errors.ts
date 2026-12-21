export class AppError extends Error {
  readonly statusCode: number

  constructor(statusCode: number, message: string) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
  }
}

export function invalid(message: string): never {
  throw new AppError(422, message)
}

export function notFound(message: string): never {
  throw new AppError(404, message)
}

export function conflict(message: string): never {
  throw new AppError(409, message)
}

export function forbidden(
  message = 'Недостаточно прав для выполнения операции',
): never {
  throw new AppError(403, message)
}

export function requiredText(
  value: string,
  label: string,
): string {
  const result = value.trim()

  if (!result) {
    invalid(`Поле «${label}» обязательно для заполнения`)
  }

  return result
}
