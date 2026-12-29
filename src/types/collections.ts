export interface BrandVoice {
  tone: string
  formality: string
  language: string
  notes: string
}

export interface ActionPoint {
  id: string
  text: string
  done: boolean
}

export interface AnalysisMetrics {
  avg_rating?: number
  positive_percentage?: number
  negative_percentage?: number
  neutral_percentage?: number
  response_rate?: number
  total_reviews?: number
  [key: string]: unknown
}

export interface Business {
  id: string
  name: string
  vertical: string
  address: string
  brand_voice: BrandVoice | null
  current_rating: number
  review_count: number
  last_ingested_at: string
  last_import_file: string
  created_at: string
  owner: string
  created: string
  updated: string
}

export interface Review {
  id: string
  business_id: string
  source: string
  external_id: string
  author_name: string
  rating: number
  text: string
  language: string
  reviewed_at: string
  existing_reply: string
  replied: boolean
  created_at: string
  created: string
  updated: string
}

export interface RatingSnapshot {
  id: string
  business_id: string
  rating: number
  review_count: number
  captured_at: string
  created: string
  updated: string
}

export interface Analysis {
  id: string
  business_id: string
  status: 'pending' | 'running' | 'done' | 'failed'
  model: string
  summary: string
  metrics: AnalysisMetrics | null
  reviews_analyzed: number
  error: string
  is_stale: boolean
  created_at: string
  completed_at: string
  created: string
  updated: string
}

export interface Theme {
  id: string
  analysis_id: string
  label: string
  category:
    | 'quality'
    | 'service'
    | 'staff'
    | 'wait'
    | 'price'
    | 'ambiance'
    | 'cleanliness'
    | 'other'
  sentiment: 'positive' | 'neutral' | 'negative'
  priority: number
  priority_score: number
  frequency: number
  avg_rating: number
  summary: string
  action_points: ActionPoint[] | null
  sample_quotes: string[] | null
  created: string
  updated: string
}

export interface ThemeReview {
  id: string
  theme_id: string
  review_id: string
  created: string
  updated: string
}

export interface ReplyDraft {
  id: string
  review_id: string
  text: string
  tone: string
  model: string
  status: 'draft' | 'edited' | 'copied'
  published_at: string
  created_at: string
  created: string
  updated: string
}

export interface BusinessFact {
  id: string
  business_id: string
  category: string
  text: string
  fact_embedding: number[] | null
  active: boolean
  created: string
  updated: string
}
