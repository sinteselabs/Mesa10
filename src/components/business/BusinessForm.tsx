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
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { createBusiness, updateBusiness } from '@/services/business'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import type { Business, BrandVoice } from '@/types/collections'

const VERTICALS = ['Restaurante', 'Salão', 'Clínica', 'Academia', 'Pousada', 'Oficina', 'Serviços']

interface BusinessFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  business?: Business | null
  onSuccess: () => void
}

export function BusinessForm({ open, onOpenChange, business, onSuccess }: BusinessFormProps) {
  const [saving, setSaving] = useState(false)
  const [name, setName] = useState('')
  const [vertical, setVertical] = useState('')
  const [address, setAddress] = useState('')
  const [tone, setTone] = useState('')
  const [formality, setFormality] = useState('')
  const [language, setLanguage] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (open) {
      setName(business?.name || '')
      setVertical(business?.vertical || '')
      setAddress(business?.address || '')
      setTone(business?.brand_voice?.tone || '')
      setFormality(business?.brand_voice?.formality || '')
      setLanguage(business?.brand_voice?.language || '')
      setNotes(business?.brand_voice?.notes || '')
    }
  }, [business, open])

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error('O nome do negócio é obrigatório.')
      return
    }
    setSaving(true)
    const brandVoice: BrandVoice = { tone, formality, language, notes }
    try {
      if (business) {
        await updateBusiness(business.id, { name, vertical, address, brand_voice: brandVoice })
      } else {
        await createBusiness({ name, vertical, address, brand_voice: brandVoice })
      }
      toast.success('Alterações salvas')
      onOpenChange(false)
      onSuccess()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{business ? 'Editar Negócio' : 'Novo Negócio'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-5 py-2">
          <div className="space-y-2">
            <Label htmlFor="biz-name">Nome</Label>
            <Input
              id="biz-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome do negócio"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="biz-vertical">Vertical</Label>
            <Input
              id="biz-vertical"
              value={vertical}
              onChange={(e) => setVertical(e.target.value)}
              placeholder="Ex: Restaurante"
              list="vertical-list"
            />
            <datalist id="vertical-list">
              {VERTICALS.map((v) => (
                <option key={v} value={v} />
              ))}
            </datalist>
          </div>
          <div className="space-y-2">
            <Label htmlFor="biz-address">Endereço</Label>
            <Textarea
              id="biz-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Endereço completo"
              rows={2}
            />
          </div>
          <div className="space-y-3 rounded-lg border border-border p-4 bg-accent/30">
            <p className="text-sm font-semibold text-foreground">Voz da Marca</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="bv-tone">Tom</Label>
                <Input
                  id="bv-tone"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  placeholder="Ex: Amigável"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bv-formality">Formalidade</Label>
                <Input
                  id="bv-formality"
                  value={formality}
                  onChange={(e) => setFormality(e.target.value)}
                  placeholder="Ex: Formal"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bv-language">Idioma</Label>
                <Input
                  id="bv-language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  placeholder="Ex: Português"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bv-notes">Notas</Label>
              <Textarea
                id="bv-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notas adicionais sobre a marca"
                rows={2}
              />
            </div>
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
