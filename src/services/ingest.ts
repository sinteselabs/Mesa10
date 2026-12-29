import pb from '@/lib/pocketbase/client'

export interface IngestReview {
  source: string
  external_id: string
  author_name: string
  rating: number
  text: string
  language: string
  reviewed_at: string
  existing_reply?: string
  replied: boolean
}

export interface IngestResponse {
  inserted: number
  updated: number
  with_embedding: number
}

export const ingestReviews = async (
  businessId: string,
  reviews: IngestReview[],
): Promise<IngestResponse> => {
  return await pb.send('/backend/v1/ingest', {
    method: 'POST',
    body: JSON.stringify({ business_id: businessId, reviews }),
    headers: { 'Content-Type': 'application/json' },
  })
}
