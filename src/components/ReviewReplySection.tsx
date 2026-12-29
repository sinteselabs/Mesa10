import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Loader2, Sparkles, Copy, RefreshCw, Check, AlertCircle, X } from 'lucide-react'
import { generateReply, updateReplyDraft } from '@/services/reply-draft'
import { toast } from 'sonner'
import type { Review } from '@/types/collections'

const TONES = [
  { value: 'professional', label: 'Profissional' },
  { value: 'friendly', label: 'Amigável' },
  { value: 'empathetic', label: 'Empático' },
  { value: 'concise', label: 'Conciso' },
]

export function ReviewReplySection({ review }: { review: Review }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [draftId, setDraftId] = useState<string | null>(null)
  const [draftText, setDraftText] = useState('')
  const [tone, setTone] = useState('professional')
  const [copied, setCopied] = useState(false)
  const [hasEdited, setHasEdited] = useState(false)

  const handleGenerate = async (selectedTone?: string) => {
    setLoading(true)
    setError(null)
    try {
      const result = await generateReply(review.id, selectedTone || tone)
      setDraftId(result.id)
      setDraftText(result.text)
      setHasEdited(false)
      setCopied(false)
    } catch {
      setError('Falha ao gerar resposta. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  const handleToneChange = (newTone: string) => {
    setTone(newTone)
    handleGenerate(newTone)
  }

  const handleTextChange = (value: string) => {
    setDraftText(value)
    if (!hasEdited && draftId) {
      setHasEdited(true)
      updateReplyDraft(draftId, { text: value, status: 'edited' }).catch(() => {})
    }
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draftText)
      setCopied(true)
      if (draftId) {
        await updateReplyDraft(draftId, { status: 'copied' })
      }
      toast.success('Resposta copiada para a área de transferência!')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Falha ao copiar resposta')
    }
  }

  if (!open) {
    return (
      <div className="mt-3 pt-3 border-t border-border">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setOpen(true)
            handleGenerate()
          }}
          className="gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Gerar Resposta
        </Button>
      </div>
    )
  }

  return (
    <div className="mt-3 pt-3 border-t border-border space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Tom:</span>
          <Select value={tone} onValueChange={handleToneChange} disabled={loading}>
            <SelectTrigger className="h-8 w-36 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TONES.map((t) => (
                <SelectItem key={t.value} value={t.value} className="text-xs">
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setOpen(false)} className="h-8 px-2">
          <X className="w-3.5 h-3.5" />
        </Button>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
          <Loader2 className="w-4 h-4 animate-spin" />
          Gerando resposta...
        </div>
      )}

      {error && !loading && (
        <div className="flex flex-col gap-2 py-2">
          <div className="flex items-center gap-2 text-sm text-red-500">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleGenerate()}
            className="w-fit gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Tentar novamente
          </Button>
        </div>
      )}

      {!loading && !error && draftText && (
        <>
          <Textarea
            value={draftText}
            onChange={(e) => handleTextChange(e.target.value)}
            className="min-h-[100px] text-sm resize-y"
            placeholder="Resposta gerada..."
          />
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleGenerate()}
              className="gap-1.5"
              disabled={loading}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Regenerar
            </Button>
            <Button variant="default" size="sm" onClick={handleCopy} className="gap-1.5">
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copiado!' : 'Copiar'}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
