import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Quote,
  Flame,
  AlertTriangle,
  Star,
  UtensilsCrossed,
  ConciergeBell,
  Users,
  Clock,
  Tag,
  Lamp,
  SprayCan,
  CircleEllipsis,
  type LucideIcon,
} from 'lucide-react'
import type { Theme } from '@/types/collections'
import { cn } from '@/lib/utils'

const categoryConfig: Record<string, { label: string; icon: LucideIcon; color: string }> = {
  quality: { label: 'Qualidade', icon: UtensilsCrossed, color: 'text-amber-600 bg-amber-100' },
  service: { label: 'Atendimento', icon: ConciergeBell, color: 'text-blue-600 bg-blue-100' },
  staff: { label: 'Equipe', icon: Users, color: 'text-purple-600 bg-purple-100' },
  wait: { label: 'Espera', icon: Clock, color: 'text-orange-600 bg-orange-100' },
  price: { label: 'Preço', icon: Tag, color: 'text-emerald-600 bg-emerald-100' },
  ambiance: { label: 'Ambiente', icon: Lamp, color: 'text-pink-600 bg-pink-100' },
  cleanliness: { label: 'Limpeza', icon: SprayCan, color: 'text-cyan-600 bg-cyan-100' },
  other: { label: 'Outro', icon: CircleEllipsis, color: 'text-gray-600 bg-gray-100' },
}

const sentimentStyles: Record<string, string> = {
  positive: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  neutral: 'bg-amber-100 text-amber-700 border-amber-200',
  negative: 'bg-red-100 text-red-700 border-red-200',
}

const sentimentLabels: Record<string, string> = {
  positive: 'Positivo',
  neutral: 'Neutro',
  negative: 'Negativo',
}

const HIGH_PRIORITY_THRESHOLD = 10
const CRITICAL_FREQUENCY_THRESHOLD = 3

interface ThemeCardProps {
  theme: Theme
  onToggleActionPoint: (themeId: string, actionPointId: string) => void
}

export function ThemeCard({ theme, onToggleActionPoint }: ThemeCardProps) {
  const isHighPriority = theme.priority_score >= HIGH_PRIORITY_THRESHOLD
  const isCritical =
    theme.sentiment === 'negative' && theme.frequency >= CRITICAL_FREQUENCY_THRESHOLD
  const catConfig = categoryConfig[theme.category] || categoryConfig.other
  const CatIcon = catConfig.icon

  return (
    <Card
      className={cn(
        'animate-fade-in-up transition-shadow hover:shadow-md',
        isHighPriority && 'ring-2 ring-primary/40',
      )}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold">
              {theme.priority}
            </span>
            <div
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
                catConfig.color,
              )}
            >
              <CatIcon className="h-4 w-4" />
            </div>
            {isHighPriority && <Flame className="h-4 w-4 text-orange-500" />}
            <CardTitle className="text-base">{theme.label}</CardTitle>
          </div>
          <div className="flex flex-col gap-1 items-end">
            {isCritical && (
              <Badge className="bg-red-600 text-white hover:bg-red-600 gap-1 animate-fade-in">
                <AlertTriangle className="h-3 w-3" />
                Crítico
              </Badge>
            )}
            <Badge variant="outline" className={cn('border', sentimentStyles[theme.sentiment])}>
              {sentimentLabels[theme.sentiment]}
            </Badge>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-1">
          <Badge variant="secondary" className="text-xs gap-1">
            <CatIcon className="h-3 w-3" />
            {catConfig.label}
          </Badge>
          <Badge variant="secondary" className="text-xs">
            {theme.frequency} menção(ões)
          </Badge>
          {typeof theme.avg_rating === 'number' && theme.avg_rating > 0 && (
            <Badge className="text-xs gap-1 bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100">
              <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
              {theme.avg_rating.toFixed(1)}/5
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">{theme.summary}</p>
        {theme.action_points && theme.action_points.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase text-muted-foreground mb-1.5">
              Plano de Ação
            </p>
            <ul className="space-y-2">
              {theme.action_points.map((ap) => (
                <li key={ap.id} className="flex items-start gap-2 text-sm">
                  <Checkbox
                    checked={ap.done}
                    onCheckedChange={() => onToggleActionPoint(theme.id, ap.id)}
                    className="mt-0.5"
                  />
                  <span className={cn(ap.done && 'line-through text-muted-foreground')}>
                    {ap.text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {theme.sample_quotes && theme.sample_quotes.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase text-muted-foreground mb-1.5">Excertos</p>
            <div className="space-y-1.5">
              {theme.sample_quotes.slice(0, 3).map((q, i) => (
                <div key={i} className="flex items-start gap-1.5">
                  <Quote className="h-3 w-3 text-muted-foreground mt-1 shrink-0" />
                  <p className="text-xs italic text-muted-foreground">{q}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
