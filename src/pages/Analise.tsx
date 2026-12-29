import { Loader2, Building2 } from 'lucide-react'
import { AnalysisPanel } from '@/components/AnalysisPanel'
import useBusinessStore from '@/stores/use-business-store'

export default function Analise() {
  const { activeBusiness, loading } = useBusinessStore()

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!activeBusiness) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Building2 className="h-12 w-12 text-muted-foreground mb-3" />
        <p className="text-muted-foreground">Cadastre um negócio nas configurações primeiro.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Análise de Reputação</h1>
        <p className="text-sm text-muted-foreground mt-1">
          A inteligência lê todas as avaliações do seu negócio, agrupa o que os clientes mais
          comentam e transforma em diagnóstico e plano de ação — de{' '}
          <span className="font-medium text-foreground">{activeBusiness.name}</span>.
        </p>
      </div>
      <AnalysisPanel businessId={activeBusiness.id} business={activeBusiness} />
    </div>
  )
}
