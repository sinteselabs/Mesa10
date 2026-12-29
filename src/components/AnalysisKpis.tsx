import { Card, CardContent } from '@/components/ui/card'
import { Star, MessageSquare, CheckCircle2, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AnalysisKpisProps {
  avgRating: number
  reviewCount: number
  responseRate: number
}

function KpiCard({
  icon: Icon,
  label,
  value,
  iconColor,
}: {
  icon: LucideIcon
  label: string
  value: string
  iconColor: string
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2">
          <Icon className={cn('h-5 w-5', iconColor)} />
          <div>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-lg font-bold">{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function AnalysisKpis({ avgRating, reviewCount, responseRate }: AnalysisKpisProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <KpiCard
        icon={Star}
        label="Nota Média"
        value={avgRating.toFixed(1)}
        iconColor="text-amber-500"
      />
      <KpiCard
        icon={MessageSquare}
        label="Avaliações"
        value={String(reviewCount)}
        iconColor="text-blue-500"
      />
      <KpiCard
        icon={CheckCircle2}
        label="% Respondidas"
        value={`${responseRate.toFixed(0)}%`}
        iconColor="text-emerald-500"
      />
    </div>
  )
}
