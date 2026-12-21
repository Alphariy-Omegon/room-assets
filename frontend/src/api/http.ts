import axios from 'axios'
import { API_URL } from '@/config/env'
import { clearToken, getToken } from '@/utils/storage'
import type { ProblemDetails } from '@/types'

export const SESSION_EXPIRED_EVENT = 'rb:session-expired'

export const http = axios.create({
  baseURL: API_URL,
  timeout: 90_000,
  headers: {
    Accept: 'application/json, application/problem+json',
  },
})

http.interceptors.request.use((config) => {
  const token = getToken()

  if (token && config.url !== '/auth/login') {
    config.headers.set('Authorization', `Bearer ${token}`)
  }

  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      error.config?.url !== '/auth/login'
    ) {
      const token = getToken()
      const sentToken = error.config?.headers?.get('Authorization')

      if (token && sentToken === `Bearer ${token}`) {
        clearToken()
        window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
      }
    }

    return Promise.reject(error)
  },
)

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ProblemDetails>(error)) {
    const data = error.response?.data
    const status = error.response?.status

    if (error.code === 'ECONNABORTED') {
      return 'Сервер слишком долго не отвечает. Повтори попытку.'
    }

    if (!error.response) {
      return 'Не удалось подключиться к серверу. Проверь соединение.'
    }

    if (typeof data?.detail === 'string' && data.detail.trim()) {
      return data.detail
    }

    switch (status) {
      case 400:
        return 'Проверь правильность заполнения полей.'
      case 401:
        return 'Неверная почта или пароль либо истёк срок сеанса.'
      case 403:
        return 'Недостаточно прав для выполнения операции.'
      case 404:
        return 'Запрашиваемая запись не найдена.'
      case 409:
        return 'Операция невозможна из-за конфликта данных.'
      case 422:
        return 'Данные не соответствуют правилам системы.'
      case 429:
        return 'Слишком много запросов. Повтори попытку позже.'
      case 503:
        return 'Сервис временно недоступен.'
      default:
        return 'Ошибка сервера. Повтори попытку позже.'
    }
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return 'Не удалось выполнить операцию.'
}
