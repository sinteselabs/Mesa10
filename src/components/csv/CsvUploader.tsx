import { useState, useRef, useCallback } from 'react'
import {
  Upload,
  FileText,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileUp,
  RotateCcw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { parseCsv, type CsvParseResult } from '@/lib/csv'
import { ingestReviews } from '@/services/ingest'
import { uploadImportFile } from '@/services/business'
import useBusinessStore from '@/stores/use-business-store'
import { toast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'

export function CsvUploader() {
  const { activeBusiness } = useBusinessStore()
  const [dragging, setDragging] = useState(false)
  const [fileName, setFileName] = useState<string | null>(null)
  const [parseResult, setParseResult] = useState<CsvParseResult | null>(null)
  const [processing, setProcessing] = useState(false)
  const [result, setResult] = useState<{ imported: number; errors: number } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<File | null>(null)

  const handleFile = useCallback((file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      toast({
        title: 'Formato inválido',
        description: 'Apenas arquivos .csv são aceitos.',
        variant: 'destructive',
      })
      return
    }
    setFileName(file.name)
    setResult(null)
    fileRef.current = file
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      setParseResult(parseCsv(text))
    }
    reader.onerror = () => {
      toast({
        title: 'Erro de leitura',
        description: 'Não foi possível ler o arquivo.',
        variant: 'destructive',
      })
    }
    reader.readAsText(file)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) handleFile(file)
    },
    [handleFile],
  )

  const handleImport = async () => {
    if (!activeBusiness || !parseResult || parseResult.reviews.length === 0) return
    setProcessing(true)
    try {
      if (fileRef.current) {
        await uploadImportFile(activeBusiness.id, fileRef.current)
      }
      const res = await ingestReviews(activeBusiness.id, parseResult.reviews)
      setResult({
        imported: res.inserted + res.updated,
        errors: parseResult.errors.length,
      })
      toast({
        title: 'Importação concluída',
        description: `${res.inserted + res.updated} avaliações processadas.`,
      })
    } catch {
      toast({
        title: 'Erro na importação',
        description: 'Falha ao processar o arquivo. Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setProcessing(false)
    }
  }

  const reset = () => {
    setFileName(null)
    setParseResult(null)
    setResult(null)
    fileRef.current = null
    if (inputRef.current) inputRef.current.value = ''
  }

  if (!activeBusiness) {
    return (
      <p className="text-sm text-muted-foreground text-center py-8">
        Selecione um negócio ativo para importar avaliações.
      </p>
    )
  }

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
      />

      {!fileName && (
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={cn(
            'border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors',
            dragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50',
          )}
        >
          <Upload className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
          <p className="text-sm font-medium">Arraste um arquivo CSV aqui</p>
          <p className="text-xs text-muted-foreground mt-1">ou clique para selecionar</p>
          <p className="text-xs text-muted-foreground mt-3">
            Colunas: source, external_id, author_name, rating, text, language, reviewed_at,
            existing_reply, replied
          </p>
        </div>
      )}

      {fileName && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 p-3 bg-accent rounded-lg">
            <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
            <span className="text-sm truncate flex-1">{fileName}</span>
            {!processing && !result && (
              <Button size="sm" variant="ghost" onClick={reset}>
                Trocar
              </Button>
            )}
          </div>

          {parseResult && (
            <>
              {parseResult.errors.length > 0 && (
                <Alert variant="destructive">
                  <AlertCircle className="w-4 h-4" />
                  <AlertDescription>
                    <p className="font-medium">{parseResult.errors.length} erro(s) de formatação</p>
                    <ul className="mt-1 text-xs space-y-0.5 max-h-32 overflow-y-auto">
                      {parseResult.errors.slice(0, 10).map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                      {parseResult.errors.length > 10 && (
                        <li>... e mais {parseResult.errors.length - 10} erro(s)</li>
                      )}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}
              <p className="text-sm text-muted-foreground">
                {parseResult.reviews.length} avaliação(ões) válida(s) pronta(s) para importação.
              </p>
            </>
          )}

          {result && (
            <Alert>
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <AlertDescription className="space-y-1">
                <p className="font-medium">{result.imported} avaliações importadas com sucesso.</p>
                {result.errors > 0 && (
                  <p className="text-sm text-muted-foreground">
                    {result.errors} erros de formatação encontrados.
                  </p>
                )}
              </AlertDescription>
            </Alert>
          )}

          {processing && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              Processando importação...
            </div>
          )}

          {!result && !processing && parseResult && parseResult.reviews.length > 0 && (
            <Button onClick={handleImport} className="w-full" disabled={processing}>
              <FileUp className="w-4 h-4 mr-2" />
              Confirmar Importação
            </Button>
          )}

          {result && (
            <Button variant="outline" onClick={reset} className="w-full">
              <RotateCcw className="w-4 h-4 mr-2" />
              Nova Importação
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
