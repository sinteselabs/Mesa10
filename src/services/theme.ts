import pb from '@/lib/pocketbase/client'
import type { Theme } from '@/types/collections'

export const getThemes = async (analysisId: string): Promise<Theme[]> => {
  return await pb.collection('theme').getFullList({
    filter: `analysis_id = "${analysisId}"`,
    sort: 'priority',
  })
}

export const getTheme = async (id: string): Promise<Theme> => {
  return await pb.collection('theme').getOne(id)
}

export const createTheme = async (data: Partial<Theme>): Promise<Theme> => {
  return await pb.collection('theme').create(data)
}

export const updateTheme = async (id: string, data: Partial<Theme>): Promise<Theme> => {
  return await pb.collection('theme').update(id, data)
}

export const deleteTheme = async (id: string): Promise<void> => {
  await pb.collection('theme').delete(id)
}
