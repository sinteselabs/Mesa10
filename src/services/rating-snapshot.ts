import pb from '@/lib/pocketbase/client'
import type { RatingSnapshot } from '@/types/collections'

export const getRatingSnapshots = async (businessId: string): Promise<RatingSnapshot[]> => {
  return await pb.collection('rating_snapshot').getFullList({
    filter: `business_id = "${businessId}"`,
    sort: '-captured_at',
  })
}

export const getLatestSnapshot = async (businessId: string): Promise<RatingSnapshot | null> => {
  const results = await pb.collection('rating_snapshot').getList(1, 1, {
    filter: `business_id = "${businessId}"`,
    sort: '-captured_at',
  })
  return results.items.length > 0 ? results.items[0] : null
}

export const createRatingSnapshot = async (
  data: Partial<RatingSnapshot>,
): Promise<RatingSnapshot> => {
  return await pb.collection('rating_snapshot').create(data)
}
