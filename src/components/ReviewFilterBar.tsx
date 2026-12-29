import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Star, MessageSquare } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Theme } from '@/types/collections'

interface ReviewFilterBarProps {
  search: string
  onSearchChange: (value: string) => void
  ratingFilter: number | null
  onRatingFilterChange: (rating: number | null) => void
  statusFilter: 'all' | 'unanswered'
  onStatusFilterChange: (status: 'all' | 'unanswered') => void
  themes: Theme[]
  selectedTheme: string | null
  onThemeChange: (themeId: string | null) => void
}

export function ReviewFilterBar({
  search,
  onSearchChange,
  ratingFilter,
  onRatingFilterChange,
  statusFilter,
  onStatusFilterChange,
  themes,
  selectedTheme,
  onThemeChange,
}: ReviewFilterBarProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
      <Input
        type="search"
        placeholder="Buscar avaliações..."
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        className="sm:max-w-xs bg-card min-h-[44px]"
      />
      <div className="flex items-center gap-1.5 flex-wrap">
        <Button
          variant={statusFilter === 'all' ? 'default' : 'outline'}
          size="sm"
          onClick={() => onStatusFilterChange('all')}
          className="min-h-[44px] sm:min-h-0 text-xs"
        >
          Todas
        </Button>
        <Button
          variant={statusFilter === 'unanswered' ? 'default' : 'outline'}
          size="sm"
          onClick={() => onStatusFilterChange('unanswered')}
          className={cn(
            'min-h-[44px] sm:min-h-0 text-xs gap-1',
            statusFilter === 'unanswered' && 'font-semibold',
          )}
        >
          <MessageSquare className="w-3 h-3" />
          Sem resposta
        </Button>
      </div>
      <div className="flex items-center gap-1.5 flex-wrap">
        {[5, 4, 3, 2, 1].map((star) => (
          <Button
            key={star}
            variant={ratingFilter === star ? 'default' : 'outline'}
            size="sm"
            onClick={() => onRatingFilterChange(ratingFilter === star ? null : star)}
            className={cn(
              'min-h-[44px] sm:min-h-0 min-w-[44px] text-xs gap-1',
              ratingFilter === star && 'font-semibold',
            )}
          >
            {star}
            <Star className={cn('w-3 h-3', ratingFilter === star && 'fill-current')} />
          </Button>
        ))}
      </div>
      {themes.length > 0 && (
        <Select
          value={selectedTheme || 'all'}
          onValueChange={(val) => onThemeChange(val === 'all' ? null : val)}
        >
          <SelectTrigger className="h-[44px] sm:h-8 w-44 text-xs">
            <SelectValue placeholder="Todos os temas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">
              Todos os temas
            </SelectItem>
            {themes.map((t) => (
              <SelectItem key={t.id} value={t.id} className="text-xs">
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  )
}
