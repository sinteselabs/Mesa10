import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Loader2, AlertCircle, RefreshCw, ArrowLeft, BrainCircuit } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { AnalysisProgress } from '@/components/AnalysisProgress'
import { getAnalysis, createAnalysis, triggerAnalysis } from '@/services/analysis'
import { useRealtime } from '@/hooks/use-realtime'
import { cn } from '@/lib/utils'
import type { Analysis } from '@/types/collections'

export default function AnaliseProcessando() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [analysis, setAnalysis] = useState<Analysis | null>(null)
  const [loading, setLoading] = useState(true)
  const [retrying, setRetrying] = useState(false)

  const loadAnalysis = useCallback(async () => {
    if (!id) return
    try {
      const record = await getAnalysis(id)
      setAnalysis(record)
      if (record.status === 'done') {
        navigate('/analise', { replace: true })
      }
    } catch {
      setAnalysis(null)
    } finally {
      setLoading(false)
    }
  }, [id, navigate])

  useEffect(() => {
    setLoading(true)
    loadAnalysis()
  }, [loadAnalysis])

  useRealtime<Analysis>('analysis', (e) => {
    if (e.record.id === id) {
      setAnalysis(e.record)
      if (e.record.status === 'done') {
        navigate('/analise', { replace: true })
      }
    }
  })

  const handleRetry = async () => {
    if (!analysis?.business_id) return
    setRetrying(true)
    try {
      const newAnalysis = await createAnalysis({
        business_id: analysis.business_id,
        status: 'pending',
        created_at: new Date().toISOString(),
        reviews_analyzed: 0,
        is_stale: false,
      })
      triggerAnalysis(analysis.business_id, newAnalysis.id).catch(() => {})
      navigate(`/analise/processando/${newAnalysis.id}`, { replace: true })
      setAnalysis(newAnalysis)
      setLoading(false)
    } catch {
      /* ignored */
    } finally {
      setRetrying(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-muted-foreground">Carregando análise...</p>
      </div>
    )
  }

  if (!analysis) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-muted-foreground">Aguardando a análise iniciar...</p>
        <Button variant="outline" onClick={() => navigate('/analise')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Voltar para Análise
        </Button>
      </div>
    )
  }

  const isFailed = analysis.status === 'failed'
  const isActive = analysis.status === 'pending' || analysis.status === 'running'

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-2">
          <BrainCircuit className={cn('h-8 w-8 text-primary', isActive && 'animate-pulse')} />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">
          {isFailed ? 'Falha na Análise' : 'Processando Análise'}
        </h1>
        <p className="text-muted-foreground">
          {isFailed
            ? 'Ocorreu um erro durante o processamento da sua análise.'
            : 'Aguarde enquanto processamos as avaliações do seu negócio.'}
        </p>
      </div>

      {isActive && (
        <Card className="border-primary/20">
          <CardContent className="py-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Progresso</span>
              <span className="text-sm text-muted-foreground">
                {analysis.status === 'pending' ? 'Iniciando...' : 'Processando...'}
              </span>
            </div>
            <Progress value={analysis.status === 'pending' ? 15 : 60} className="h-2" />
          </CardContent>
        </Card>
      )}

      {isFailed ? (
        <Card className="border-destructive/20">
          <CardContent className="py-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-6 w-6 text-destructive shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-medium text-destructive">Erro no processamento</p>
                <p className="text-sm text-muted-foreground">
                  {analysis.error || 'Erro desconhecido durante a análise.'}
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <Button onClick={handleRetry} disabled={retrying}>
                {retrying ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                Tentar de novo
              </Button>
              <Button variant="outline" onClick={() => navigate('/analise')}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <AnalysisProgress status={analysis.status} />
      )}
    </div>
  )
}
