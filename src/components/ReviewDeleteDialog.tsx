import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'
import { deleteReviewCascade } from '@/services/review'
import { toast } from 'sonner'

interface ReviewDeleteDialogProps {
  reviewId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted: () => void
}

export function ReviewDeleteDialog({
  reviewId,
  open,
  onOpenChange,
  onDeleted,
}: ReviewDeleteDialogProps) {
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await deleteReviewCascade(reviewId)
      toast.success('Avaliação excluída com sucesso.')
      onOpenChange(false)
      onDeleted()
    } catch {
      toast.error('Falha ao excluir avaliação.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Excluir avaliação</DialogTitle>
          <DialogDescription>
            Tem certeza? Esta ação não pode ser desfeita. Todos os rascunhos de resposta e
            associações de temas também serão removidos.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={deleting}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
            {deleting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Excluir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
