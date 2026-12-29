import { cn } from '@/lib/utils'
import { LucideIcon, Sparkles } from 'lucide-react'

interface EmptyStateProps {
  title?: string
  description?: string
  icon?: LucideIcon
  className?: string
}

export function EmptyState({
  title = 'Nada por aqui ainda',
  description = 'Os dados aparecerão aqui assim que estiverem disponíveis.',
  icon: Icon = Sparkles,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center py-12 px-4 text-center h-full min-h-[300px] bg-card rounded-xl border border-border',
        className,
      )}
    >
      <div className="w-16 h-16 bg-accent rounded-full flex items-center justify-center mb-6 animate-fade-in-up">
        <Icon className="w-8 h-8 text-primary" />
      </div>
      <h3
        className="text-xl font-semibold text-foreground mb-2 animate-fade-in-up"
        style={{ animationDelay: '100ms', animationFillMode: 'both' }}
      >
        {title}
      </h3>
      <p
        className="text-muted-foreground max-w-md animate-fade-in-up"
        style={{ animationDelay: '200ms', animationFillMode: 'both' }}
      >
        {description}
      </p>
    </div>
  )
}
