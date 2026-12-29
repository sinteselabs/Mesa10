import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { BrainCircuit, Loader2, AlertCircle, Sparkles, AlertTriangle } from 'lucide-react'
import { ErrorState } from '@/components/ErrorState'
import { ThemeSkeletonList } from '@/components/ThemeSkeleton'
import { getLatestAnalysis, createAnalysis, triggerAnalysis } from '@/services/analysis'
import { getThemes, updateTheme } from '@/services/theme'
import { getRatingSnapshots } from '@/services/rating-snapshot'
import { getReviewStats } from '@/services/review'
import { useRealtime } from '@/hooks/use-realtime'
import { AnalysisHeader } from '@/components/AnalysisHeader'
import { AnalysisKpis } from '@/components/AnalysisKpis'
import { ThemeCard } from '@/components/ThemeCard'
import type { Analysis, Theme, Business, RatingSnapshot } from '@/types/collections'

interface Props {
  businessId: string
  business: Business
}

export function AnalysisPanel({ businessId, business }: Props) {
  const navigate = useNavigate()
  const [analysis, setAnalysis] = useState<Analysis | null>(null)
  const [themes, setThemes] = useState<Theme[]>([])
  const [snapshots, setSnapshots] = useState<RatingSnapshot[]>([])
  const [reviewStats, setReviewStats] = useState({ total: 0, replied: 0, percentage: 0 })
  const [loading, setLoading] = useState(true)
  const [triggering, setTriggering] = useState(false)
  const [error, setError] = useState(false)
  const loadData = useCallback(async () => {
    setError(false)
    try {
      const [latest, snaps, stats] = await Promise.all([
        getLatestAnalysis(businessId),
        getRatingSnapshots(businessId),
        getReviewStats(businessId),
      ])
      setAnalysis(latest)
      setSnapshots(snaps)
      setReviewStats(stats)
      setThemes(latest?.status === 'done' ? await getThemes(latest.id) : [])
    } catch {
      setError(true)
      setAnalysis(null)
      setThemes([])
    } finally {
      setLoading(false)
    }
  }, [businessId])
  useEffect(() => {
    setLoading(true)
    loadData()
  }, [loadData])
  useRealtime<Analysis>('analysis', (e) => {
    if (e.record.business_id === businessId) loadData()
  })
  useRealtime<Theme>('theme', () => {
    if (analysis?.status === 'done') loadData()
  })
  const handleAnalyze = async () => {
    setTriggering(true)
    try {
      const newAnalysis = await createAnalysis({
        business_id: businessId,
        status: 'pending',
        created_at: new Date().toISOString(),
        reviews_analyzed: 0,
        is_stale: false,
      })
      setAnalysis(newAnalysis)
      setThemes([])
      triggerAnalysis(businessId, newAnalysis.id).catch(() => {})
      navigate(`/analise/processando/${newAnalysis.id}`)
    } catch {
      /* ignored */
    } finally {
      setTriggering(false)
    }
  }
  const handleToggleActionPoint = async (themeId: string, apId: string) => {
    const theme = themes.find((t) => t.id === themeId)
    if (!theme?.action_points) return
    const updated = theme.action_points.map((ap) =>
      ap.id === apId ? { ...ap, done: !ap.done } : ap,
    )
    setThemes((prev) => prev.map((t) => (t.id === themeId ? { ...t, action_points: updated } : t)))
    try {
      await updateTheme(themeId, { action_points: updated })
    } catch {
      loadData()
    }
  }
  const isRunning = analysis?.status === 'pending' || analysis?.status === 'running'
  const isStale = analysis?.is_stale === true && analysis?.status === 'done'
  const avgRating = analysis?.metrics?.avg_rating ?? business.current_rating
  if (loading)
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
        <ThemeSkeletonList count={4} />
      </div>
    )
  if (error)
    return (
      <ErrorState
        title="Falha ao carregar análise"
        description="Não foi possível carregar os dados da análise. Tente novamente."
        onRetry={loadData}
      />
    )
  if (!analysis)
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <BrainCircuit className="h-12 w-12 text-muted-foreground mb-3" />
          <p className="text-muted-foreground mb-4">Nenhuma análise realizada ainda.</p>
          <Button onClick={handleAnalyze} disabled={triggering}>
            <Sparkles className="h-4 w-4 mr-2" /> Iniciar Primeira Análise
          </Button>
        </CardContent>
      </Card>
    )
  return (
    <div className="space-y-6">
      <AnalysisHeader
        business={business}
        snapshots={snapshots}
        onTrigger={handleAnalyze}
        triggering={triggering}
        isRunning={isRunning}
      />
      {isStale && (
        <Alert className="border-amber-400 bg-amber-50 text-amber-900 animate-fade-in">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <AlertTitle>Atenção</AlertTitle>
          <AlertDescription className="text-amber-800">
            Novas avaliações foram recebidas. Sua análise atual está desatualizada.
          </AlertDescription>
        </Alert>
      )}
      {isRunning && (
        <Card className="border-primary/20">
          <CardContent className="flex items-center gap-3 py-6">
            <BrainCircuit className="h-8 w-8 text-primary animate-pulse" />
            <div className="flex-1">
              <p className="font-medium">
                {analysis?.status === 'pending'
                  ? 'Iniciando análise...'
                  : 'Processando avaliações com IA...'}
              </p>
              <Progress value={analysis?.status === 'running' ? 50 : 10} className="mt-2" />
            </div>
          </CardContent>
        </Card>
      )}
      {analysis?.status === 'failed' && (
        <Card className="border-destructive/20">
          <CardContent className="flex items-center gap-3 py-6">
            <AlertCircle className="h-8 w-8 text-destructive" />
            <div>
              <p className="font-medium text-destructive">Falha na análise</p>
              <p className="text-sm text-muted-foreground">
                {analysis.error || 'Erro desconhecido'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}
      {analysis?.status === 'done' && (
        <>
          <AnalysisKpis
            avgRating={avgRating}
            reviewCount={business.review_count}
            responseRate={reviewStats.percentage}
          />
          {analysis.summary && (
            <Card>
              <CardContent className="p-4">
                <h3 className="text-sm font-semibold mb-2">Análise Inteligente</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{analysis.summary}</p>
              </CardContent>
            </Card>
          )}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold">Temas Identificados</h3>
            {themes.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum tema encontrado.</p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {themes.map((t) => (
                  <ThemeCard key={t.id} theme={t} onToggleActionPoint={handleToggleActionPoint} />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
