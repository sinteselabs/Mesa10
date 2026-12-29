import pb from '@/lib/pocketbase/client'
import type { Business, BrandVoice } from '@/types/collections'

export const getBusinesses = async (): Promise<Business[]> => {
  return await pb.collection('business').getFullList<Business>({
    sort: '-created',
  })
}

export const getBusiness = async (id: string): Promise<Business> => {
  return await pb.collection('business').getOne<Business>(id)
}

export const createBusiness = async (data: {
  name: string
  vertical?: string
  address?: string
  brand_voice?: BrandVoice | null
  current_rating?: number
  review_count?: number
}): Promise<Business> => {
  const owner = pb.authStore.record?.id
  if (!owner) {
    throw new Error('Usuário deve estar autenticado para criar um negócio')
  }
  return await pb.collection('business').create<Business>({
    ...data,
    owner,
  })
}

export const updateBusiness = async (
  id: string,
  data: Partial<
    Pick<
      Business,
      'name' | 'vertical' | 'address' | 'brand_voice' | 'current_rating' | 'review_count'
    >
  >,
): Promise<Business> => {
  return await pb.collection('business').update<Business>(id, data)
}

export const deleteBusiness = async (id: string): Promise<void> => {
  await pb.collection('business').delete(id)
}

export const uploadImportFile = async (id: string, file: File): Promise<Business> => {
  const formData = new FormData()
  formData.append('last_import_file', file)
  return await pb.collection('business').update<Business>(id, formData)
}
