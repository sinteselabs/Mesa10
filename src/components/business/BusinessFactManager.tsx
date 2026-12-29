import { useState, useEffect, useCallback } from 'react'
import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react'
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
import { BusinessFactForm } from './BusinessFactForm'
import { getFacts, saveFact, deleteFact } from '@/services/business-fact'
import { useRealtime } from '@/hooks/use-realtime'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import useBusinessStore from '@/stores/use-business-store'
import type { BusinessFact } from '@/types/collections'

const CATEGORY_LABELS: Record<string, string> = {
  horarios: 'Horários',
  politicas: 'Políticas',
  destaques: 'Destaques',
  melhorias: 'Melhorias',
  contato: 'Contato',
  outros: 'Outros',
}

export function BusinessFactManager() {
  const { activeBusiness } = useBusinessStore()
  const [facts, setFacts] = useState<BusinessFact[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<BusinessFact | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<BusinessFact | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const loadFacts = useCallback(async () => {
    if (!activeBusiness) {
      setFacts([])
      setLoading(false)
      return
    }
    try {
      const list = await getFacts(activeBusiness.id)
      setFacts(list)
    } catch (err) {
      toast.error('Não foi possível carregar os fatos.', {
        description: getErrorMessage(err),
      })
    } finally {
      setLoading(false)
    }
  }, [activeBusiness])

  useEffect(() => {
    if (activeBusiness) {
      setLoading(true)
      loadFacts()
    } else {
      setFacts([])
      setLoading(false)
    }
  }, [activeBusiness, loadFacts])

  useRealtime(
    'business_fact',
    () => {
      loadFacts()
    },
    !!activeBusiness,
  )

  const handleCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const handleEdit = (fact: BusinessFact) => {
    setEditing(fact)
    setFormOpen(true)
  }

  const handleToggle = async (fact: BusinessFact) => {
    setTogglingId(fact.id)
    try {
      await saveFact({
        business_id: fact.business_id,
        id: fact.id,
        category: fact.category,
        text: fact.text,
        active: !fact.active,
      })
      await loadFacts()
    } catch (err) {
      toast.error('Erro ao alterar status do fato.', {
        description: getErrorMessage(err),
      })
    } finally {
      setTogglingId(null)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteFact(deleteTarget.id)
      toast.success('Fato excluído com sucesso.')
      setDeleteTarget(null)
      await loadFacts()
    } catch (err) {
      toast.error('Erro ao excluir fato.', { description: getErrorMessage(err) })
    } finally {
      setDeleting(false)
    }
  }

  if (!activeBusiness) {
    return (
      <EmptyState
        icon={BookOpen}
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
          <Skeleton key={i} className="h-24 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  return (
    <>
      {facts.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Nenhum fato cadastrado"
          description="Adicione informações sobre seu negócio para que a IA gere respostas mais precisas."
          className="min-h-[200px] border-dashed bg-background shadow-none"
        />
      ) : (
        <div className="space-y-3">
          {facts.map((fact) => (
            <Card key={fact.id} className="transition-all">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="secondary">
                        {CATEGORY_LABELS[fact.category] || fact.category}
                      </Badge>
                      <Badge variant={fact.active ? 'default' : 'outline'}>
                        {fact.active ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </div>
                    <p className="text-sm text-foreground">{fact.text}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <Switch
                      checked={fact.active}
                      disabled={togglingId === fact.id}
                      onCheckedChange={() => handleToggle(fact)}
                    />
                    <div className="flex gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => handleEdit(fact)}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => setDeleteTarget(fact)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <Button variant="outline" className="w-full border-dashed mt-3" onClick={handleCreate}>
        <Plus className="w-4 h-4 mr-2" /> Adicionar Fato
      </Button>
      <BusinessFactForm
        open={formOpen}
        onOpenChange={setFormOpen}
        businessId={activeBusiness.id}
        fact={editing}
        onSuccess={loadFacts}
      />
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir fato</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este fato? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Excluindo...' : 'Excluir'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
