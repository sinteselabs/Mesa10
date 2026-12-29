import { useState } from 'react'
import { Star, Loader2, Plus } from 'lucide-react'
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
import { cn } from '@/lib/utils'
import { ingestReviews, type IngestReview } from '@/services/ingest'
import useBusinessStore from '@/stores/use-business-store'
import { toast } from '@/hooks/use-toast'

const SOURCE_OPTIONS = [
  { value: 'Google', label: 'Google' },
  { value: 'iFood', label: 'iFood' },
  { value: 'Booking', label: 'Booking' },
  { value: 'Outra', label: 'Outra' },
]

interface FormErrors {
  author_name?: string
  text?: string
  rating?: string
}

export function ManualReviewForm() {
  const { activeBusiness } = useBusinessStore()
  const [source, setSource] = useState('Google')
  const [authorName, setAuthorName] = useState('')
  const [rating, setRating] = useState(5)
  const [text, setText] = useState('')
  const [date, setDate] = useState('')
  const [hoverRating, setHoverRating] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})

  const validate = (): boolean => {
    const newErrors: FormErrors = {}
    if (!authorName.trim()) newErrors.author_name = 'Nome do autor é obrigatório.'
    if (!text.trim()) newErrors.text = 'O texto da avaliação é obrigatório.'
    if (rating < 1 || rating > 5) newErrors.rating = 'Selecione uma nota de 1 a 5.'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const resetForm = () => {
    setSource('Google')
    setAuthorName('')
    setRating(5)
    setText('')
    setDate('')
    setErrors({})
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeBusiness) return
    if (!validate()) return

    setSubmitting(true)
    try {
      const reviewedAt = date
        ? new Date(date + 'T00:00:00').toISOString()
        : new Date().toISOString()

      const review: IngestReview = {
        source,
        external_id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        author_name: authorName.trim(),
        rating,
        text: text.trim(),
        language: 'pt',
        reviewed_at: reviewedAt,
        existing_reply: '',
        replied: false,
      }

      await ingestReviews(activeBusiness.id, [review])
      toast({
        title: 'Avaliação adicionada',
        description: 'A avaliação foi importada e será processada.',
      })
      resetForm()
    } catch {
      toast({
        title: 'Erro ao adicionar',
        description: 'Não foi possível salvar a avaliação. Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (!activeBusiness) {
    return (
      <p className="text-sm text-muted-foreground text-center py-8">
        Selecione um negócio ativo para adicionar avaliações.
      </p>
    )
  }

  const todayStr = new Date().toISOString().split('T')[0]

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="manual-source">Fonte</Label>
          <Select value={source} onValueChange={setSource}>
            <SelectTrigger id="manual-source" className="w-full">
              <SelectValue placeholder="Selecione a fonte" />
            </SelectTrigger>
            <SelectContent>
              {SOURCE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="manual-date">
            Data <span className="text-muted-foreground text-xs">(opcional)</span>
          </Label>
          <Input
            id="manual-date"
            type="date"
            value={date}
            max={todayStr}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="manual-author">
          Nome do autor <span className="text-destructive">*</span>
        </Label>
        <Input
          id="manual-author"
          value={authorName}
          onChange={(e) => {
            setAuthorName(e.target.value)
            if (errors.author_name) setErrors((p) => ({ ...p, author_name: undefined }))
          }}
          placeholder="Ex: Maria Silva"
          className={cn(errors.author_name && 'border-destructive')}
        />
        {errors.author_name && <p className="text-sm text-destructive">{errors.author_name}</p>}
      </div>

      <div className="space-y-2">
        <Label>
          Nota <span className="text-destructive">*</span>
        </Label>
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
                aria-label={`Avaliar com ${value} estrela(s)`}
              >
                <Star
                  width={28}
                  height={28}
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
        {errors.rating && <p className="text-sm text-destructive">{errors.rating}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="manual-text">
          Texto da avaliação <span className="text-destructive">*</span>
        </Label>
        <Textarea
          id="manual-text"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            if (errors.text) setErrors((p) => ({ ...p, text: undefined }))
          }}
          placeholder="Cole ou digite o conteúdo da avaliação do cliente..."
          rows={5}
          className={cn(errors.text && 'border-destructive', 'resize-none')}
        />
        {errors.text && <p className="text-sm text-destructive">{errors.text}</p>}
      </div>

      <Button type="submit" disabled={submitting} className="w-full">
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Salvando...
          </>
        ) : (
          <>
            <Plus className="w-4 h-4 mr-2" />
            Adicionar avaliação
          </>
        )}
      </Button>
    </form>
  )
}
