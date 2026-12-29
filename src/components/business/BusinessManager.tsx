import { useState } from 'react'
import { Building2, Check, Pencil, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/EmptyState'
import { BusinessForm } from './BusinessForm'
import { cn } from '@/lib/utils'
import useBusinessStore from '@/stores/use-business-store'
import type { Business } from '@/types/collections'

export function BusinessManager() {
  const { businesses, activeBusiness, setActiveBusiness, refreshBusinesses, loading } =
    useBusinessStore()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Business | null>(null)

  const handleCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const handleEdit = (biz: Business) => {
    setEditing(biz)
    setFormOpen(true)
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2].map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (businesses.length === 0) {
    return (
      <>
        <EmptyState
          icon={Building2}
          title="Cadastre seu primeiro negócio"
          description="Adicione seu estabelecimento para começar a gerenciar sua reputação."
          className="min-h-[200px] border-dashed bg-background shadow-none"
        />
        <Button className="w-full mt-3" onClick={handleCreate}>
          <Plus className="w-4 h-4 mr-2" /> Adicionar Negócio
        </Button>
        <BusinessForm
          open={formOpen}
          onOpenChange={setFormOpen}
          business={editing}
          onSuccess={refreshBusinesses}
        />
      </>
    )
  }

  return (
    <>
      <div className="space-y-3">
        {businesses.map((biz) => {
          const isActive = activeBusiness?.id === biz.id
          return (
            <Card key={biz.id} className={cn('transition-all', isActive && 'ring-2 ring-primary')}>
              <CardContent className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      'w-10 h-10 rounded-lg flex items-center justify-center shrink-0',
                      isActive ? 'bg-primary/10' : 'bg-accent',
                    )}
                  >
                    <Building2
                      className={cn('w-5 h-5', isActive ? 'text-primary' : 'text-muted-foreground')}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-foreground truncate">{biz.name}</p>
                    <p className="text-sm text-muted-foreground truncate">
                      {biz.vertical || 'Sem categoria'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isActive ? (
                    <Badge>Ativo</Badge>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => setActiveBusiness(biz)}>
                      <Check className="w-4 h-4 mr-1" /> Ativar
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => handleEdit(biz)}>
                    <Pencil className="w-4 h-4 mr-1" /> Editar
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
        <Button variant="outline" className="w-full border-dashed" onClick={handleCreate}>
          <Plus className="w-4 h-4 mr-2" /> Adicionar Negócio
        </Button>
      </div>
      <BusinessForm
        open={formOpen}
        onOpenChange={setFormOpen}
        business={editing}
        onSuccess={refreshBusinesses}
      />
    </>
  )
}
