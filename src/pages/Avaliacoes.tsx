import { useState, useEffect, useMemo } from 'react'
import { Star, Building2, MessageSquareQuote } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { ReviewCard } from '@/components/ReviewCard'
import { ReviewFilterBar } from '@/components/ReviewFilterBar'
import { ReviewSkeletonList } from '@/components/ReviewSkeleton'
import { BatchReplyButton } from '@/components/BatchReplyButton'
import { useRealtime } from '@/hooks/use-realtime'
import useBusinessStore from '@/stores/use-business-store'
import { getReviews } from '@/services/review'
import { getLatestAnalysis } from '@/services/analysis'
import { getThemes } from '@/services/theme'
import { getThemeReviews } from '@/services/theme-review'
import type { Review, Theme } from '@/types/collections'

export default function Avaliacoes() {
  const { activeBusiness } = useBusinessStore()
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [search, setSearch] = useState('')
  const [ratingFilter, setRatingFilter] = useState<number | null>(null)
  const [statusFilter, setStatusFilter] = useState<'all' | 'unanswered'>('all')
  const [themes, setThemes] = useState<Theme[]>([])
  const [selectedTheme, setSelectedTheme] = useState<string | null>(null)
  const [themeReviewIds, setThemeReviewIds] = useState<Set<string> | null>(null)

  const loadReviews = async () => {
    if (!activeBusiness) {
      setReviews([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(false)
    try {
      const data = await getReviews(activeBusiness.id)
      setReviews(data)
    } catch {
      setError(true)
      setReviews([])
    } finally {
      setLoading(false)
    }
  }

  const loadThemes = async () => {
    if (!activeBusiness) {
      setThemes([])
      return
    }
    try {
      const analysis = await getLatestAnalysis(activeBusiness.id)
      if (analysis && analysis.status === 'done') {
        const themeData = await getThemes(analysis.id)
        setThemes(themeData)
      } else {
        setThemes([])
      }
    } catch {
      setThemes([])
    }
  }

  useEffect(() => {
    loadReviews()
    setSearch('')
    setRatingFilter(null)
    setStatusFilter('all')
    setSelectedTheme(null)
    setThemeReviewIds(null)
    loadThemes()
  }, [activeBusiness?.id])

  useEffect(() => {
    if (!selectedTheme) {
      setThemeReviewIds(null)
      return
    }
    getThemeReviews(selectedTheme)
      .then((trs) => setThemeReviewIds(new Set(trs.map((tr) => tr.review_id))))
      .catch(() => setThemeReviewIds(null))
  }, [selectedTheme])

  useRealtime<Review>('review', () => {
    if (activeBusiness) loadReviews()
  })

  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (ratingFilter !== null && r.rating !== ratingFilter) return false
      if (search && !r.text?.toLowerCase().includes(search.toLowerCase())) return false
      if (statusFilter === 'unanswered' && r.replied && r.existing_reply) return false
      if (themeReviewIds && !themeReviewIds.has(r.id)) return false
      return true
    })
  }, [reviews, search, ratingFilter, statusFilter, themeReviewIds])

  if (!activeBusiness) {
    return (
      <div className="animate-fade-in flex flex-col h-full">
        <h1 className="text-3xl font-bold tracking-tight text-foreground mb-8">Avaliações</h1>
        <EmptyState
          icon={Building2}
          title="Selecione um negócio"
          description="Selecione um negócio para ver as avaliações."
        />
      </div>
    )
  }

  if (error) {
    return (
      <div className="animate-fade-in flex flex-col h-full pb-20 lg:pb-0">
        <h1 className="text-3xl font-bold tracking-tight text-foreground mb-8">Avaliações</h1>
        <ErrorState
          title="Falha ao carregar avaliações"
          description="Não foi possível carregar as avaliações. Tente novamente."
          onRetry={loadReviews}
        />
      </div>
    )
  }

  return (
    <div className="animate-fade-in flex flex-col h-full pb-20 lg:pb-0">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Avaliações</h1>
          <p className="text-muted-foreground mt-1">
            Gerencie e responda às avaliações dos seus clientes.
          </p>
        </div>
        {!loading && !error && reviews.length > 0 && (
          <BatchReplyButton reviews={reviews} onComplete={loadReviews} />
        )}
      </div>

      <div className="mb-6">
        <ReviewFilterBar
          search={search}
          onSearchChange={setSearch}
          ratingFilter={ratingFilter}
          onRatingFilterChange={setRatingFilter}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          themes={themes}
          selectedTheme={selectedTheme}
          onThemeChange={setSelectedTheme}
        />
      </div>

      {loading ? (
        <ReviewSkeletonList count={6} />
      ) : filteredReviews.length === 0 ? (
        <EmptyState
          icon={reviews.length === 0 ? Star : MessageSquareQuote}
          title={reviews.length === 0 ? 'Nenhuma avaliação encontrada' : 'Nenhum resultado'}
          description={
            reviews.length === 0
              ? 'Suas avaliações do Google e outras plataformas serão listadas aqui. Faça a ingestão de dados ou aguarde novas avaliações.'
              : 'Tente ajustar os filtros para encontrar o que procura.'
          }
        />
      ) : (
        <div className="space-y-3 pb-4">
          <p className="text-sm text-muted-foreground">
            {filteredReviews.length} {filteredReviews.length === 1 ? 'avaliação' : 'avaliações'}
          </p>
          {filteredReviews.map((review) => (
            <ReviewCard key={review.id} review={review} onModified={loadReviews} />
          ))}
        </div>
      )}
    </div>
  )
}
