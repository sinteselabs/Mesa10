import pb from '@/lib/pocketbase/client'
import type { BusinessFact } from '@/types/collections'

export const FACT_CATEGORIES = [
  'horarios',
  'politicas',
  'destaques',
  'melhorias',
  'contato',
  'outros',
] as const

export type FactCategory = (typeof FACT_CATEGORIES)[number]

export const FACT_CATEGORY_LABELS: Record<FactCategory, string> = {
  horarios: 'Horários',
  politicas: 'Políticas',
  destaques: 'Destaques',
  melhorias: 'Melhorias',
  contato: 'Contato',
  outros: 'Outros',
}

export const getBusinessFacts = async (businessId: string): Promise<BusinessFact[]> => {
  return await pb.collection('business_fact').getFullList<BusinessFact>({
    filter: `business_id = "${businessId}"`,
    sort: '-created',
  })
}

export const deleteBusinessFact = async (id: string): Promise<void> => {
  await pb.collection('business_fact').delete(id)
}

export const saveBusinessFact = async (data: {
  business_id: string
  id?: string
  text: string
  category: string
  active: boolean
}): Promise<{
  id: string
  business_id: string
  category: string
  text: string
  active: boolean
  embedding_pending: boolean
  message: string
}> => {
  return await pb.send('/backend/v1/facts/save', {
    method: 'POST',
    body: JSON.stringify(data),
    headers: { 'Content-Type': 'application/json' },
  })
}
