import pb from '@/lib/pocketbase/client'
import type { ReplyDraft } from '@/types/collections'

export interface GeneratedReply {
  id: string
  text: string
  tone: string
  status: string
}

export const getReplyDrafts = async (reviewId: string): Promise<ReplyDraft[]> => {
  return await pb.collection('reply_draft').getFullList({
    filter: `review_id = "${reviewId}"`,
    sort: '-created_at',
  })
}

export const getReplyDraft = async (id: string): Promise<ReplyDraft> => {
  return await pb.collection('reply_draft').getOne(id)
}

export const createReplyDraft = async (data: Partial<ReplyDraft>): Promise<ReplyDraft> => {
  return await pb.collection('reply_draft').create(data)
}

export const updateReplyDraft = async (
  id: string,
  data: Partial<ReplyDraft>,
): Promise<ReplyDraft> => {
  return await pb.collection('reply_draft').update(id, data)
}

export const deleteReplyDraft = async (id: string): Promise<void> => {
  await pb.collection('reply_draft').delete(id)
}

export const generateReply = async (reviewId: string, tone: string): Promise<GeneratedReply> => {
  return await pb.send('/backend/v1/reply', {
    method: 'POST',
    body: JSON.stringify({ review_id: reviewId, tone }),
    headers: { 'Content-Type': 'application/json' },
  })
}

export const getReplyDraftReviewIds = async (reviewIds: string[]): Promise<Set<string>> => {
  if (reviewIds.length === 0) return new Set()
  const filter = reviewIds.map((id) => `review_id = "${id}"`).join(' || ')
  const drafts = await pb.collection('reply_draft').getFullList<{ review_id: string }>({
    filter,
    fields: 'review_id',
  })
  return new Set(drafts.map((d) => d.review_id))
}
