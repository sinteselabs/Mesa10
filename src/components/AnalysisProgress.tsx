import { useState, useEffect } from 'react'
import { Loader2, CheckCircle2, Circle } from 'lucide-react'
import { cn } from '@/lib/utils'

const STEPS = [
  {
    label: 'Coletando avaliações',
    description: 'Buscando e organizando as avaliações dos seus clientes',
  },
  {
    label: 'Agrupando temas',
    description: 'Identificando padrões e agrupando avaliações similares',
  },
  {
    label: 'Gerando diagnóstico',
    description: 'Criando insights e planos de ação com inteligência artificial',
  },
]

interface AnalysisProgressProps {
  status: 'pending' | 'running' | 'done' | 'failed'
}

export function AnalysisProgress({ status }: AnalysisProgressProps) {
  const [currentStep, setCurrentStep] = useState(0)

  useEffect(() => {
    if (status === 'pending') {
      setCurrentStep(0)
    } else if (status === 'running') {
      if (currentStep < 2) {
        const timer = setTimeout(() => setCurrentStep((s) => s + 1), 4000)
        return () => clearTimeout(timer)
      }
    } else if (status === 'done') {
      setCurrentStep(3)
    }
  }, [status, currentStep])

  const isActive = status === 'pending' || status === 'running'

  return (
    <div className="space-y-3">
      {STEPS.map((step, index) => {
        const isComplete = index < currentStep || status === 'done'
        const isCurrent = index === currentStep && isActive
        const isWaiting = index > currentStep && status !== 'done'

        return (
          <div
            key={index}
            className={cn(
              'flex items-start gap-4 rounded-lg border p-4 transition-all duration-500',
              isComplete && 'border-emerald-200 bg-emerald-50',
              isCurrent && 'border-primary/30 bg-primary/5',
              isWaiting && 'border-border bg-card opacity-60',
            )}
          >
            <div className="mt-0.5 shrink-0">
              {isComplete ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-600" />
              ) : isCurrent ? (
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              ) : (
                <Circle className="h-6 w-6 text-muted-foreground" />
              )}
            </div>
            <div className="space-y-1">
              <p
                className={cn(
                  'font-medium',
                  isComplete && 'text-emerald-900',
                  isCurrent && 'text-foreground',
                  isWaiting && 'text-muted-foreground',
                )}
              >
                {step.label}
              </p>
              <p className="text-sm text-muted-foreground">{step.description}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
