import { useState, useEffect, useCallback } from 'react'
import { Plus, Pencil, Trash2, Lightbulb } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { BusinessFactForm } from './BusinessFactForm'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import {
  getBusinessFacts,
  deleteBusinessFact,
  saveBusinessFact,
  FACT_CATEGORY_LABELS,
} from '@/services/business-fact'
import { useRealtime } from '@/hooks/use-realtime'
import useBusinessStore from '@/stores/use-business-store'
import type { BusinessFact } from '@/types/collections'

export function BusinessFactManager() {
  const { activeBusiness } = useBusinessStore()
  const [facts, setFacts] = useState<BusinessFact[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingFact, setEditingFact] = useState<BusinessFact | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const loadFacts = useCallback(async () => {
    if (!activeBusiness?.id) {
      setFacts([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const list = await getBusinessFacts(activeBusiness.id)
      setFacts(list)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [activeBusiness?.id])

  useEffect(() => {
    loadFacts()
  }, [loadFacts])

  useRealtime('business_fact', () => {
    loadFacts()
  })

  const handleCreate = () => {
    setEditingFact(null)
    setFormOpen(true)
  }

  const handleEdit = (fact: BusinessFact) => {
    setEditingFact(fact)
    setFormOpen(true)
  }

  const handleToggleActive = async (fact: BusinessFact) => {
    if (!activeBusiness?.id) return
    setTogglingId(fact.id)
    try {
      await saveBusinessFact({
        business_id: activeBusiness.id,
        id: fact.id,
        text: fact.text,
        category: fact.category,
        active: !fact.active,
      })
      toast.success(!fact.active ? 'Fato ativado.' : 'Fato desativado.')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setTogglingId(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteId) return
    setDeleting(true)
    try {
      await deleteBusinessFact(deleteId)
      toast.success('Fato excluído com sucesso.')
      setDeleteId(null)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setDeleting(false)
    }
  }

  if (!activeBusiness) {
    return (
      <EmptyState
        icon={Lightbulb}
        title="Selecione um negócio"
        description="Escolha um negócio ativo para gerenciar sua base de conhecimento."
        className="min-h-[200px] border-dashed bg-background shadow-none"
      />
    )
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (error) {
    return <ErrorState description={error} onRetry={loadFacts} />
  }

  return (
    <>
      <div className="space-y-3">
        {facts.length === 0 ? (
          <EmptyState
            icon={Lightbulb}
            title="Nenhum fato cadastrado"
            description="Adicione informações sobre seu negócio para que a IA gere respostas mais precisas."
            className="min-h-[200px] border-dashed bg-background shadow-none"
          />
        ) : (
          facts.map((fact) => (
            <Card key={fact.id} className="transition-all">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="secondary">
                        {FACT_CATEGORY_LABELS[fact.category as keyof typeof FACT_CATEGORY_LABELS] ||
                          fact.category}
                      </Badge>
                      <Badge variant={fact.active ? 'default' : 'outline'}>
                        {fact.active ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </div>
                    <p className="text-sm text-foreground whitespace-pre-wrap">{fact.text}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Switch
                      checked={fact.active}
                      disabled={togglingId === fact.id}
                      onCheckedChange={() => handleToggleActive(fact)}
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleEdit(fact)}
                      className="h-8 w-8"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setDeleteId(fact.id)}
                      className={cn('h-8 w-8 text-destructive hover:text-destructive')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
        <Button variant="outline" className="w-full border-dashed" onClick={handleCreate}>
          <Plus className="w-4 h-4 mr-2" /> Adicionar Fato
        </Button>
      </div>

      <BusinessFactForm
        open={formOpen}
        onOpenChange={setFormOpen}
        businessId={activeBusiness.id}
        fact={editingFact}
        onSuccess={loadFacts}
      />

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir fato</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este fato? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? 'Excluindo...' : 'Excluir'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
