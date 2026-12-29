import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StarRatingProps {
  rating: number
  size?: number
  className?: string
}

export function StarRating({ rating, size = 16, className }: StarRatingProps) {
  return (
    <div className={cn('flex items-center gap-0.5', className)}>
      {Array.from({ length: 5 }).map((_, i) => {
        const filled = i < Math.round(rating)
        return (
          <Star
            key={i}
            width={size}
            height={size}
            className={cn(
              'transition-colors',
              filled ? 'fill-amber-400 text-amber-400' : 'fill-muted text-muted-foreground/30',
            )}
          />
        )
      })}
    </div>
  )
}
