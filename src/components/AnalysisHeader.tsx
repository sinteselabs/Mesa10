import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { StarRating } from '@/components/StarRating'
import { TrendingUp, TrendingDown, Minus, RefreshCw, Loader2 } from 'lucide-react'
import type { Business, RatingSnapshot } from '@/types/collections'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import { getNewReviewsCount } from '@/services/review'
import { getLatestDoneAnalysis } from '@/services/analysis'

interface AnalysisHeaderProps {
  business: Business
  snapshots: RatingSnapshot[]
  onTrigger: () => void
  triggering: boolean
  isRunning: boolean
}

export function AnalysisHeader({
  business,
  snapshots,
  onTrigger,
  triggering,
  isRunning,
}: AnalysisHeaderProps) {
  const { toast } = useToast()
  const [checking, setChecking] = useState(false)

  const hasTrend = snapshots.length >= 2
  const trendDiff = hasTrend ? snapshots[0].rating - snapshots[1].rating : 0
  const TrendIcon = trendDiff > 0 ? TrendingUp : trendDiff < 0 ? TrendingDown : Minus
  const trendColor =
    trendDiff > 0 ? 'text-emerald-600' : trendDiff < 0 ? 'text-red-600' : 'text-muted-foreground'
  const trendLabel = trendDiff > 0 ? 'Subindo' : trendDiff < 0 ? 'Caindo' : 'Estável'

  const handleTrigger = async () => {
    setChecking(true)
    try {
      const lastAnalysis = await getLatestDoneAnalysis(business.id)
      const sinceDate = lastAnalysis?.completed_at || null
      const newCount = await getNewReviewsCount(business.id, sinceDate)

      if (newCount === 0) {
        toast({
          description: 'Nenhum comentário novo desde a última análise.',
        })
        return
      }

      onTrigger()
      toast({
        description: `Análise enriquecida com ${newCount} novo(s) comentário(s).`,
      })
    } catch {
      toast({
        variant: 'destructive',
        description: 'Erro ao verificar novos comentários. Tente novamente.',
      })
    } finally {
      setChecking(false)
    }
  }

  return (
    <Card>
      <CardContent className="p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight">{business.name}</h2>
            <div className="flex items-center gap-3 flex-wrap">
              <StarRating rating={business.current_rating} size={20} />
              <span className="text-lg font-semibold">{business.current_rating.toFixed(1)}</span>
              {hasTrend && (
                <span className={cn('flex items-center gap-1 text-sm font-medium', trendColor)}>
                  <TrendIcon className="h-4 w-4" />
                  {trendLabel}
                </span>
              )}
            </div>
          </div>
          <Button
            variant="outline"
            onClick={handleTrigger}
            disabled={triggering || isRunning || checking}
            className="shrink-0"
          >
            {triggering || isRunning || checking ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-2" />
            )}
            Reprocessar com novos comentários
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
