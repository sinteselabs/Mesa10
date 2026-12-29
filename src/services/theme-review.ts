import pb from '@/lib/pocketbase/client'
import type { ThemeReview } from '@/types/collections'

export const getThemeReviews = async (themeId: string): Promise<ThemeReview[]> => {
  return await pb.collection('theme_review').getFullList({
    filter: `theme_id = "${themeId}"`,
  })
}

export const getReviewThemes = async (reviewId: string): Promise<ThemeReview[]> => {
  return await pb.collection('theme_review').getFullList({
    filter: `review_id = "${reviewId}"`,
  })
}

export const createThemeReview = async (data: Partial<ThemeReview>): Promise<ThemeReview> => {
  return await pb.collection('theme_review').create(data)
}

export const deleteThemeReview = async (id: string): Promise<void> => {
  await pb.collection('theme_review').delete(id)
}
