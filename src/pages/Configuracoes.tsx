import { BusinessManager } from '@/components/business/BusinessManager'
import { BusinessFactManager } from '@/components/business-fact/BusinessFactManager'
import { DemoDataLoader } from '@/components/dev/DemoDataLoader'
import { ManualReviewForm } from '@/components/ManualReviewForm'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { EmptyState } from '@/components/EmptyState'
import { CsvUploader } from '@/components/csv/CsvUploader'
import { Link2Off } from 'lucide-react'

export default function Configuracoes() {
  return (
    <div className="animate-fade-in max-w-4xl mx-auto md:mx-0">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Configurações</h1>
        <p className="text-muted-foreground mt-1">Gerencie seus negócios e preferências.</p>
      </div>

      <div className="grid gap-8 pb-10">
        <Card className="shadow-subtle">
          <CardHeader>
            <CardTitle>Meus Negócios</CardTitle>
            <CardDescription>
              Selecione, crie ou edite os estabelecimentos que você gerencia.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BusinessManager />
          </CardContent>
        </Card>

        <Card className="shadow-subtle hover:shadow-elevation transition-shadow">
          <CardHeader>
            <CardTitle>Base de conhecimento (para respostas)</CardTitle>
            <CardDescription>
              A IA usa estes fatos, quando relevantes, para responder às avaliações — e nunca
              inventa o que não está aqui.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BusinessFactManager />
          </CardContent>
        </Card>

        <Card className="shadow-subtle hover:shadow-elevation transition-shadow">
          <CardHeader>
            <CardTitle>Integrações</CardTitle>
            <CardDescription>Conecte suas contas para sincronizar dados.</CardDescription>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={Link2Off}
              title="Nenhuma integração ativa"
              description="Conecte seu perfil do Google para começar a receber avaliações."
              className="min-h-[200px] border-dashed bg-background shadow-none"
            />
          </CardContent>
        </Card>

        <Card className="shadow-subtle hover:shadow-elevation transition-shadow">
          <CardHeader>
            <CardTitle>Importação de Avaliações</CardTitle>
            <CardDescription>
              Adicione avaliações manualmente ou faça upload em massa via CSV.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-foreground">
                Adicionar avaliação manualmente
              </h3>
              <p className="text-sm text-muted-foreground">
                Preencha os campos abaixo para registrar uma avaliação individual.
              </p>
              <ManualReviewForm />
            </div>

            <Accordion type="single" collapsible className="border-t border-border pt-4">
              <AccordionItem value="csv-upload" className="border-b-0">
                <AccordionTrigger className="text-sm font-medium">
                  Importar via CSV (avançado)
                </AccordionTrigger>
                <AccordionContent className="pt-4">
                  <CsvUploader />
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>

        <Card className="shadow-subtle hover:shadow-elevation transition-shadow">
          <CardHeader>
            <CardTitle>Notificações</CardTitle>
            <CardDescription>
              Escolha como deseja ser alertado sobre novas avaliações.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between bg-background p-4 rounded-lg border border-border">
              <div className="space-y-1">
                <Label className="text-base">Novas Avaliações</Label>
                <p className="text-sm text-muted-foreground">
                  Receba alertas para cada nova avaliação.
                </p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between bg-background p-4 rounded-lg border border-border">
              <div className="space-y-1">
                <Label className="text-base">Relatório Semanal</Label>
                <p className="text-sm text-muted-foreground">
                  Receba um resumo por e-mail toda segunda-feira.
                </p>
              </div>
              <Switch defaultChecked />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-subtle border-dashed border-primary/20">
          <CardHeader>
            <CardTitle>Dev Tools</CardTitle>
            <CardDescription>
              Ferramentas de desenvolvimento para popular a plataforma com dados de demonstração.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DemoDataLoader />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
