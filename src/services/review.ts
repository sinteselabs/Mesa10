import pb from '@/lib/pocketbase/client'
import type { Review } from '@/types/collections'

export const getReviews = async (businessId: string): Promise<Review[]> => {
  return await pb.collection('review').getFullList({
    filter: `business_id = "${businessId}"`,
    sort: '-reviewed_at',
  })
}

export const getReview = async (id: string): Promise<Review> => {
  return await pb.collection('review').getOne(id)
}

export const createReview = async (data: Partial<Review>): Promise<Review> => {
  return await pb.collection('review').create(data)
}

export const updateReview = async (id: string, data: Partial<Review>): Promise<Review> => {
  return await pb.collection('review').update(id, data)
}

export const deleteReview = async (id: string): Promise<void> => {
  await pb.collection('review').delete(id)
}

export const deleteReviewCascade = async (id: string): Promise<void> => {
  const drafts = await pb.collection('reply_draft').getFullList({ filter: `review_id = "${id}"` })
  for (const draft of drafts) {
    await pb.collection('reply_draft').delete(draft.id)
  }
  const themeReviews = await pb
    .collection('theme_review')
    .getFullList({ filter: `review_id = "${id}"` })
  for (const tr of themeReviews) {
    await pb.collection('theme_review').delete(tr.id)
  }
  await pb.collection('review').delete(id)
}

export const getNewReviewsCount = async (
  businessId: string,
  sinceDate: string | null,
): Promise<number> => {
  if (!sinceDate) {
    const result = await pb.collection('review').getList(1, 1, {
      filter: `business_id = "${businessId}"`,
    })
    return result.totalItems
  }
  const result = await pb.collection('review').getList(1, 1, {
    filter: `business_id = "${businessId}" && (reviewed_at > "${sinceDate}" || created_at > "${sinceDate}")`,
  })
  return result.totalItems
}

export const getReviewStats = async (businessId: string) => {
  const reviews = await pb.collection('review').getFullList<Review>({
    filter: `business_id = "${businessId}"`,
  })
  const total = reviews.length
  const replied = reviews.filter((r) => r.replied).length
  return { total, replied, percentage: total > 0 ? (replied / total) * 100 : 0 }
}
