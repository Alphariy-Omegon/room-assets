import { http } from './http'
import type { LoginPayload, LoginResponse, User } from '@/types'

export const authApi = {
  async login(payload: LoginPayload): Promise<LoginResponse> {
    const { data } = await http.post<LoginResponse>(
      '/auth/login',
      payload,
    )

    return data
  },

  async me(): Promise<User> {
    const { data } = await http.get<User>('/me')
    return data
  },

  async updateName(name: string): Promise<User> {
    const { data } = await http.patch<User>('/me', { name })
    return data
  },

  async logout(): Promise<void> {
    await http.post('/auth/logout', undefined, { timeout: 5000 })
  },
}
