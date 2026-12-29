import { getBusinesses, createBusiness } from '@/services/business'
import { ingestReviews, type IngestResponse } from '@/services/ingest'
import { DEMO_BUSINESSES } from '@/data/seed-mesa10'
import type { Business } from '@/types/collections'

export interface DemoDataResult {
  businessName: string
  created: boolean
  reviewResult?: IngestResponse
  reviewCount: number
}

export type ProgressCallback = (message: string, percent: number) => void

const BATCH_SIZE = 15

export async function loadDemoData(onProgress?: ProgressCallback): Promise<DemoDataResult[]> {
  const existing = await getBusinesses()
  const results: DemoDataResult[] = []
  const totalBiz = DEMO_BUSINESSES.length

  for (let i = 0; i < totalBiz; i++) {
    const demo = DEMO_BUSINESSES[i]
    const bizBase = (i / totalBiz) * 100
    const bizRange = (1 / totalBiz) * 100

    onProgress?.(`Criando "${demo.name}"...`, bizBase)

    let business: Business | undefined = existing.find((b) => b.name === demo.name)
    const wasCreated = !business

    if (!business) {
      business = await createBusiness({
        name: demo.name,
        vertical: demo.vertical,
        address: demo.address || undefined,
        brand_voice: demo.brand_voice,
      })
    }

    let reviewResult: IngestResponse | undefined

    if (demo.reviews.length > 0) {
      let totalInserted = 0
      let totalUpdated = 0
      let totalEmbeddings = 0
      const batches = Math.ceil(demo.reviews.length / BATCH_SIZE)

      for (let j = 0; j < batches; j++) {
        const batch = demo.reviews.slice(j * BATCH_SIZE, (j + 1) * BATCH_SIZE)
        const subPercent = bizBase + bizRange * ((j + 1) / batches)
        onProgress?.(
          `Ingerindo reviews de "${demo.name}" (lote ${j + 1}/${batches})...`,
          subPercent,
        )
        const result = await ingestReviews(business.id, batch)
        totalInserted += result.inserted
        totalUpdated += result.updated
        totalEmbeddings += result.with_embedding
      }

      reviewResult = {
        inserted: totalInserted,
        updated: totalUpdated,
        with_embedding: totalEmbeddings,
      }
    }

    results.push({
      businessName: demo.name,
      created: wasCreated,
      reviewResult,
      reviewCount: demo.reviews.length,
    })
  }

  onProgress?.('Concluído!', 100)
  return results
}
