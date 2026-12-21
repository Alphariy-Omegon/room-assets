import { http } from './http'
import type { Equipment } from '@/types'

export const equipmentApi = {
  async list(signal?: AbortSignal): Promise<Equipment[]> {
    const { data } = await http.get<Equipment[]>('/equipment', {
      signal,
    })

    return data
  },

  async create(label: string): Promise<void> {
    await http.post('/equipment', { label })
  },

  async update(id: string, label: string): Promise<void> {
    await http.patch(`/equipment/${encodeURIComponent(id)}`, {
      label,
    })
  },

  async remove(id: string): Promise<void> {
    await http.delete(`/equipment/${encodeURIComponent(id)}`)
  },
}
