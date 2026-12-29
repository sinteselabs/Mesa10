import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import {
  saveBusinessFact,
  FACT_CATEGORIES,
  FACT_CATEGORY_LABELS,
  type FactCategory,
} from '@/services/business-fact'
import type { BusinessFact } from '@/types/collections'

interface BusinessFactFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  businessId: string
  fact?: BusinessFact | null
  onSuccess: () => void
}

const PLACEHOLDERS = [
  'Reforçamos a equipe da cozinha aos sábados',
  'Abrimos Seg-Sex 18h-23h, fim de semana 12h-00h',
  'Contato: contato@boteco.com',
]

export function BusinessFactForm({
  open,
  onOpenChange,
  businessId,
  fact,
  onSuccess,
}: BusinessFactFormProps) {
  const [saving, setSaving] = useState(false)
  const [text, setText] = useState('')
  const [category, setCategory] = useState<FactCategory>('outros')
  const [active, setActive] = useState(true)

  useEffect(() => {
    if (open) {
      setText(fact?.text || '')
      setCategory((fact?.category as FactCategory) || 'outros')
      setActive(fact?.active ?? true)
    }
  }, [fact, open])

  const handleSave = async () => {
    if (!text.trim()) {
      toast.error('O texto do fato é obrigatório.')
      return
    }
    setSaving(true)
    try {
      const result = await saveBusinessFact({
        business_id: businessId,
        id: fact?.id || undefined,
        text: text.trim(),
        category,
        active,
      })
      if (result.embedding_pending) {
        toast.warning(result.message)
      } else {
        toast.success('Fato salvo com sucesso.')
      }
      onOpenChange(false)
      onSuccess()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const currentPlaceholder = PLACEHOLDERS[Math.floor(Math.random() * PLACEHOLDERS.length)]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{fact ? 'Editar Fato' : 'Novo Fato'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-5 py-2">
          <div className="space-y-2">
            <Label htmlFor="fact-text">Texto</Label>
            <Textarea
              id="fact-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={currentPlaceholder}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fact-category">Categoria</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as FactCategory)}>
              <SelectTrigger id="fact-category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FACT_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {FACT_CATEGORY_LABELS[cat]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between bg-accent/30 border border-border rounded-lg p-4">
            <div className="space-y-1">
              <Label className="text-base">Ativo</Label>
              <p className="text-sm text-muted-foreground">
                Quando ativo, a IA considera este fato ao gerar respostas.
              </p>
            </div>
            <Switch checked={active} onCheckedChange={setActive} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
