import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Star,
  MessageCircle,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  Minus,
  Building2,
  ArrowRight,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { DashboardSkeleton } from '@/components/DashboardSkeleton'
import { StarRating } from '@/components/StarRating'
import { ReviewCard } from '@/components/ReviewCard'
import useBusinessStore from '@/stores/use-business-store'
import { getReviews, getReviewStats } from '@/services/review'
import { getLatestAnalysis } from '@/services/analysis'
import { getRatingSnapshots } from '@/services/rating-snapshot'
import { useRealtime } from '@/hooks/use-realtime'
import { cn } from '@/lib/utils'
import type { Review, Analysis, RatingSnapshot } from '@/types/collections'

export default function Index() {
  const { activeBusiness, loading: bizLoading } = useBusinessStore()
  const [reviews, setReviews] = useState<Review[]>([])
  const [analysis, setAnalysis] = useState<Analysis | null>(null)
  const [snapshots, setSnapshots] = useState<RatingSnapshot[]>([])
  const [stats, setStats] = useState({ total: 0, replied: 0, percentage: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const loadData = useCallback(async () => {
    if (!activeBusiness) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(false)
    try {
      const [revs, latest, snaps, st] = await Promise.all([
        getReviews(activeBusiness.id),
        getLatestAnalysis(activeBusiness.id),
        getRatingSnapshots(activeBusiness.id),
        getReviewStats(activeBusiness.id),
      ])
      setReviews(revs.slice(0, 4))
      setAnalysis(latest)
      setSnapshots(snaps)
      setStats(st)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [activeBusiness?.id])

  useEffect(() => {
    loadData()
  }, [loadData])

  useRealtime<Review>('review', () => {
    if (activeBusiness) loadData()
  })
  useRealtime<Analysis>('analysis', () => {
    if (activeBusiness) loadData()
  })

  if (bizLoading) return <DashboardSkeleton />

  if (!activeBusiness) {
    return (
      <div className="animate-fade-in">
        <h1 className="text-3xl font-bold tracking-tight text-foreground mb-8">Painel</h1>
        <EmptyState
          icon={Building2}
          title="Bem-vindo ao Mesa 10"
          description="Cadastre seu negócio nas configurações para começar a acompanhar sua reputação online."
        />
      </div>
    )
  }

  if (error) return <ErrorState onRetry={loadData} />
  if (loading) return <DashboardSkeleton />

  const hasTrend = snapshots.length >= 2
  const trendDiff = hasTrend ? snapshots[0].rating - snapshots[1].rating : 0
  const TrendIcon = trendDiff > 0 ? TrendingUp : trendDiff < 0 ? TrendingDown : Minus
  const trendColor =
    trendDiff > 0 ? 'text-emerald-600' : trendDiff < 0 ? 'text-red-600' : 'text-muted-foreground'
  const trendLabel = trendDiff > 0 ? 'Subindo' : trendDiff < 0 ? 'Caindo' : 'Estável'

  return (
    <div className="animate-fade-in pb-20 lg:pb-0">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Painel</h1>
        <p className="text-muted-foreground mt-1 text-base">
          {activeBusiness.name} — visão geral da sua reputação
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-8">
        <Card className="shadow-subtle hover:shadow-elevation transition-shadow duration-300">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Nota Média</CardTitle>
            <Star className="h-5 w-5 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <span className="text-4xl font-bold text-foreground">
                {activeBusiness.current_rating?.toFixed(1) ?? '-'}
              </span>
              {hasTrend && (
                <span className={cn('flex items-center gap-0.5 text-sm font-medium', trendColor)}>
                  <TrendIcon className="h-4 w-4" />
                  {trendLabel}
                </span>
              )}
            </div>
            <StarRating rating={activeBusiness.current_rating ?? 0} size={14} className="mt-1" />
          </CardContent>
        </Card>

        <Card className="shadow-subtle hover:shadow-elevation transition-shadow duration-300">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avaliações</CardTitle>
            <MessageCircle className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <span className="text-4xl font-bold text-foreground">{stats.total}</span>
            <p className="text-xs text-muted-foreground mt-1">total recebido</p>
          </CardContent>
        </Card>

        <Card className="shadow-subtle hover:shadow-elevation transition-shadow duration-300 sm:col-span-2 lg:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Taxa de Resposta
            </CardTitle>
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <span className="text-4xl font-bold text-foreground">
              {stats.percentage.toFixed(0)}%
            </span>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.replied} de {stats.total} respondidas
            </p>
          </CardContent>
        </Card>
      </div>

      {analysis?.status === 'done' && analysis.summary && (
        <Card className="mb-8 border-primary/20 bg-primary/5">
          <CardContent className="p-4">
            <h3 className="text-sm font-semibold mb-1">Análise Inteligente</h3>
            <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
              {analysis.summary}
            </p>
            <Link
              to="/analise"
              className="inline-flex items-center gap-1 text-sm text-primary font-medium mt-2 hover:underline"
            >
              Ver análise completa <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>
      )}

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-foreground">Avaliações Recentes</h2>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/avaliacoes" className="gap-1">
              Ver todas <ArrowRight className="h-3 w-3" />
            </Link>
          </Button>
        </div>
        {reviews.length === 0 ? (
          <EmptyState
            icon={Star}
            title="Ainda não há avaliações"
            description="Suas avaliações aparecerão aqui assim que forem sincronizadas do Google e outras plataformas."
          />
        ) : (
          <div className="space-y-3">
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
