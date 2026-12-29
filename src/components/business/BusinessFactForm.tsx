import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { saveFact } from '@/services/business-fact'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import type { BusinessFact } from '@/types/collections'

const CATEGORIES = [
  { value: 'horarios', label: 'Horários' },
  { value: 'politicas', label: 'Políticas' },
  { value: 'destaques', label: 'Destaques' },
  { value: 'melhorias', label: 'Melhorias' },
  { value: 'contato', label: 'Contato' },
  { value: 'outros', label: 'Outros' },
]

const EXAMPLES = [
  'Reforçamos a equipe da cozinha aos sábados',
  'Abrimos Seg-Sex 18h-23h, fim de semana 12h-00h',
  'Contato: contato@boteco.com',
]

interface BusinessFactFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  businessId: string
  fact?: BusinessFact | null
  onSuccess: () => void
}

export function BusinessFactForm({
  open,
  onOpenChange,
  businessId,
  fact,
  onSuccess,
}: BusinessFactFormProps) {
  const [saving, setSaving] = useState(false)
  const [text, setText] = useState('')
  const [category, setCategory] = useState('outros')
  const [active, setActive] = useState(true)

  useEffect(() => {
    if (open) {
      setText(fact?.text || '')
      setCategory(fact?.category || 'outros')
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
      await saveFact({
        business_id: businessId,
        id: fact?.id,
        category,
        text: text.trim(),
        active,
      })
      toast.success('Fato salvo com sucesso.')
      onOpenChange(false)
      onSuccess()
    } catch (err) {
      toast.error('Erro ao salvar fato.', { description: getErrorMessage(err) })
    } finally {
      setSaving(false)
    }
  }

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
              placeholder="Digite uma informação sobre seu negócio..."
              rows={3}
            />
            <div className="text-xs text-muted-foreground space-y-0.5">
              <p>Exemplos:</p>
              {EXAMPLES.map((ex) => (
                <p key={ex}>• {ex}</p>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Categoria</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-4 bg-accent/30">
            <div className="space-y-1">
              <Label className="text-base">Ativo</Label>
              <p className="text-sm text-muted-foreground">
                A IA usará este fato ao gerar respostas.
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
