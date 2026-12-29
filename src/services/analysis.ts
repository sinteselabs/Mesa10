import pb from '@/lib/pocketbase/client'
import type { Analysis } from '@/types/collections'

export const getAnalyses = async (businessId: string): Promise<Analysis[]> => {
  return await pb.collection('analysis').getFullList({
    filter: `business_id = "${businessId}"`,
    sort: '-created_at',
  })
}

export const getAnalysis = async (id: string): Promise<Analysis> => {
  return await pb.collection('analysis').getOne(id)
}

export const getLatestAnalysis = async (businessId: string): Promise<Analysis | null> => {
  const results = await pb.collection('analysis').getList(1, 1, {
    filter: `business_id = "${businessId}"`,
    sort: '-created_at',
  })
  return results.items.length > 0 ? results.items[0] : null
}

export const createAnalysis = async (data: Partial<Analysis>): Promise<Analysis> => {
  return await pb.collection('analysis').create({ is_stale: false, ...data })
}

export const updateAnalysis = async (id: string, data: Partial<Analysis>): Promise<Analysis> => {
  return await pb.collection('analysis').update(id, data)
}

export const getLatestDoneAnalysis = async (businessId: string): Promise<Analysis | null> => {
  const results = await pb.collection('analysis').getList(1, 1, {
    filter: `business_id = "${businessId}" && status = "done"`,
    sort: '-completed_at',
  })
  return results.items.length > 0 ? (results.items[0] as Analysis) : null
}

export const triggerAnalysis = async (businessId: string, analysisId: string): Promise<unknown> => {
  return await pb.send('/backend/v1/analyze', {
    method: 'POST',
    body: JSON.stringify({ business_id: businessId, analysis_id: analysisId }),
    headers: { 'Content-Type': 'application/json' },
  })
}
