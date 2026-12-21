import { http } from './http'
import type {
  PageResult,
  Room,
  RoomDetails,
  RoomInput,
  RoomQuery,
  RoomStats,
} from '@/types'

export const roomsApi = {
  async list(
    params: RoomQuery = {},
    signal?: AbortSignal,
  ): Promise<PageResult<Room>> {
    const { data } = await http.get<PageResult<Room>>('/rooms', {
      params,
      signal,
    })

    return data
  },

  async all(): Promise<Room[]> {
    const first = await roomsApi.list({
      page: 1,
      pageSize: 100,
    })

    const items = [...first.items]

    for (let page = 2; page <= first.totalPages; page += 1) {
      const next = await roomsApi.list({
        page,
        pageSize: 100,
      })
      items.push(...next.items)
    }

    return items
  },

  async stats(signal?: AbortSignal): Promise<RoomStats> {
    const { data } = await http.get<RoomStats>('/rooms/stats', {
      signal,
    })

    return data
  },

  async get(id: string): Promise<RoomDetails> {
    const { data } = await http.get<RoomDetails>(
      `/rooms/${encodeURIComponent(id)}`,
    )

    return data
  },

  async create(payload: RoomInput): Promise<Room> {
    const { data } = await http.post<Room>('/rooms', payload)
    return data
  },

  async update(
    id: string,
    payload: Partial<RoomInput>,
  ): Promise<Room> {
    const { data } = await http.patch<Room>(
      `/rooms/${encodeURIComponent(id)}`,
      payload,
    )

    return data
  },

  async remove(id: string): Promise<void> {
    await http.delete(`/rooms/${encodeURIComponent(id)}`)
  },
}
