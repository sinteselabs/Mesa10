import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Star, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { updateReview } from '@/services/review'
import { toast } from 'sonner'
import type { Review } from '@/types/collections'

const SOURCE_OPTIONS = [
  { value: 'Google', label: 'Google' },
  { value: 'iFood', label: 'iFood' },
  { value: 'Booking', label: 'Booking' },
  { value: 'TripAdvisor', label: 'TripAdvisor' },
  { value: 'Instagram', label: 'Instagram' },
  { value: 'Outra', label: 'Outra' },
]

interface ReviewEditDialogProps {
  review: Review
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}

export function ReviewEditDialog({ review, open, onOpenChange, onSaved }: ReviewEditDialogProps) {
  const [source, setSource] = useState(review.source)
  const [authorName, setAuthorName] = useState(review.author_name || '')
  const [rating, setRating] = useState(review.rating || 5)
  const [text, setText] = useState(review.text || '')
  const [date, setDate] = useState('')
  const [hoverRating, setHoverRating] = useState(0)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setSource(review.source)
      setAuthorName(review.author_name || '')
      setRating(review.rating || 5)
      setText(review.text || '')
      const reviewedAt = review.reviewed_at
        ? new Date(review.reviewed_at).toISOString().split('T')[0]
        : ''
      setDate(reviewedAt)
    }
  }, [open, review])

  const sourceOptions = [...SOURCE_OPTIONS]
  if (review.source && !sourceOptions.some((o) => o.value === review.source)) {
    sourceOptions.push({ value: review.source, label: review.source })
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const reviewedAt = date ? new Date(date + 'T00:00:00').toISOString() : review.reviewed_at
      await updateReview(review.id, {
        source,
        author_name: authorName.trim(),
        rating,
        text: text.trim(),
        reviewed_at: reviewedAt,
      })
      toast.success('Avaliação atualizada com sucesso.')
      onOpenChange(false)
      onSaved()
    } catch {
      toast.error('Falha ao atualizar avaliação.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar avaliação</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Fonte</Label>
              <Select value={source} onValueChange={setSource}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {sourceOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Data</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Nome do autor</Label>
            <Input
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Ex: Maria Silva"
            />
          </div>
          <div className="space-y-2">
            <Label>Nota</Label>
            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => {
                const value = i + 1
                const active = value <= (hoverRating || rating)
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setRating(value)}
                    onMouseEnter={() => setHoverRating(value)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="rounded p-1 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Star
                      width={24}
                      height={24}
                      className={cn(
                        'transition-colors',
                        active
                          ? 'fill-amber-400 text-amber-400'
                          : 'fill-muted text-muted-foreground/30',
                      )}
                    />
                  </button>
                )
              })}
              <span className="ml-2 text-sm text-muted-foreground">{rating} de 5</span>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Texto da avaliação</Label>
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={5}
              className="resize-none"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Salvar alterações
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
