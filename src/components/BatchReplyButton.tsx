import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Sparkles, Loader2 } from 'lucide-react'
import { generateReply, getReplyDraftReviewIds } from '@/services/reply-draft'
import type { Review } from '@/types/collections'
import { toast } from 'sonner'

interface BatchReplyButtonProps {
  reviews: Review[]
  onComplete: () => void
}

export function BatchReplyButton({ reviews, onComplete }: BatchReplyButtonProps) {
  const [processing, setProcessing] = useState(false)
  const [current, setCurrent] = useState(0)
  const [total, setTotal] = useState(0)

  const pendingReviews = reviews.filter((r) => !r.replied)

  const handleBatch = async () => {
    if (pendingReviews.length === 0) return
    setProcessing(true)
    try {
      const draftReviewIds = await getReplyDraftReviewIds(pendingReviews.map((r) => r.id))
      const toProcess = pendingReviews.filter((r) => !draftReviewIds.has(r.id))

      if (toProcess.length === 0) {
        toast.info('Todas as avaliações pendentes já possuem rascunhos de resposta.')
        return
      }

      setTotal(toProcess.length)
      let generated = 0

      for (let i = 0; i < toProcess.length; i++) {
        setCurrent(i + 1)
        try {
          await generateReply(toProcess[i].id, 'professional')
          generated++
        } catch {
          // Continue processing remaining reviews
        }
      }

      toast.success(`${generated} respostas geradas. Revise antes de publicar.`)
      onComplete()
    } catch {
      toast.error('Falha ao processar respostas em lote.')
    } finally {
      setProcessing(false)
      setCurrent(0)
      setTotal(0)
    }
  }

  if (pendingReviews.length === 0) return null

  const progress = total > 0 ? (current / total) * 100 : 0

  return (
    <div className="flex flex-col items-end gap-2">
      {processing && (
        <div className="flex flex-col gap-1 w-full sm:w-64">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>
              Gerando {current} de {total}...
            </span>
          </div>
          <Progress value={progress} className="h-1.5" />
        </div>
      )}
      <Button onClick={handleBatch} disabled={processing} className="gap-1.5 shrink-0">
        <Sparkles className="w-4 h-4" />
        Gerar respostas pendentes
      </Button>
    </div>
  )
}
