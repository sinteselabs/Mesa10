import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Database, Loader2, CheckCircle2 } from 'lucide-react'
import { loadDemoData, type DemoDataResult } from '@/services/demo-data'
import { toast } from 'sonner'

export function DemoDataLoader() {
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [stepLabel, setStepLabel] = useState('')
  const [results, setResults] = useState<DemoDataResult[] | null>(null)

  const handleLoad = async () => {
    setLoading(true)
    setResults(null)
    setProgress(0)
    setStepLabel('Iniciando...')
    try {
      const data = await loadDemoData((msg, pct) => {
        setStepLabel(msg)
        setProgress(pct)
      })
      setResults(data)
      toast.success('Dados de demonstração carregados com sucesso!')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'erro desconhecido'
      setStepLabel(`Erro: ${msg}`)
      toast.error('Erro ao carregar dados de demonstração.')
    } finally {
      setLoading(false)
    }
  }

  const getReviewSummary = (r: DemoDataResult) => {
    if (r.reviewCount === 0) return 'Criado com sucesso (sem reviews).'
    const total = (r.reviewResult?.inserted || 0) + (r.reviewResult?.updated || 0)
    return `${total} reviews processados.`
  }

  return (
    <div className="space-y-4">
      <Button onClick={handleLoad} disabled={loading} className="w-full sm:w-auto">
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Carregando dados de demonstração...
          </>
        ) : (
          <>
            <Database className="w-4 h-4 mr-2" />
            Carregar Dados de Demonstração
          </>
        )}
      </Button>

      {loading && (
        <div className="space-y-2">
          <Progress value={progress} className="h-2" />
          <p className="text-sm text-muted-foreground">{stepLabel}</p>
        </div>
      )}

      {results && !loading && (
        <Card className="border-green-500/30 bg-green-500/5">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              Resumo do Carregamento
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {results.map((r) => (
              <div key={r.businessName} className="flex items-start gap-2 text-sm">
                <span className="font-medium text-foreground min-w-0 shrink-0">
                  {r.businessName}:
                </span>
                <span className="text-muted-foreground">{getReviewSummary(r)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
