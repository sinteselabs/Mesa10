import type { IngestReview } from '@/services/ingest'
import type { BrandVoice } from '@/types/collections'

interface DemoBusiness {
  name: string
  vertical: string
  address: string
  brand_voice: BrandVoice
  reviews: IngestReview[]
}

function daysAgoIso(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString()
}

interface ReviewTemplate {
  rating: number
  text: string
  reply?: string
  recent?: boolean // quando true, este review é forçado para os últimos ~60 dias (assinatura temporal)
}

// Distribui os reviews no tempo preservando a "assinatura temporal":
// - templates marcados com `recent: true` (ex.: reclamações de demora) caem nos últimos ~55 dias,
//   garantindo que a maioria das avaliações RECENTES com texto seja sobre o tema-assinatura.
//   Isso faz o insight "as avaliações recentes reclamam de demora" ser verdadeiro nos dados.
// - o restante se distribui do 60º ao ~500º dia atrás (densidade crescente rumo ao presente).
function generate(
  templates: ReviewTemplate[],
  authors: string[],
  count: number,
  sources: IngestReview['source'][],
  prefix: string,
): IngestReview[] {
  const recentIdx = templates.map((t, i) => (t.recent ? i : -1)).filter((i) => i >= 0)
  const olderIdx = templates.map((t, i) => (t.recent ? -1 : i)).filter((i) => i >= 0)

  // quantos slots recentes queremos (os ~10 reviews mais novos, majoritariamente do tema-assinatura).
  // Se o negócio não tem templates marcados como `recent`, não há assinatura a criar → 0 slots.
  const RECENT_SLOTS = recentIdx.length > 0 ? Math.min(10, count) : 0
  const recentDays = [2, 6, 11, 17, 24, 31, 38, 44, 51, 57] // dias atrás, do mais novo ao mais antigo

  return Array.from({ length: count }, (_, i) => {
    const author = authors[i % authors.length]
    const source = sources[i % sources.length]

    let tpl: ReviewTemplate
    let reviewedAt: string

    if (i < RECENT_SLOTS && recentIdx.length > 0) {
      // slots recentes: alterna templates "recent" (demora) com uns poucos positivos p/ soar real
      // ~70% dos recentes são do tema-assinatura, ~30% positivos intercalados
      const useRecent = i % 10 !== 3 && i % 10 !== 8
      if (useRecent || olderIdx.length === 0) {
        tpl = templates[recentIdx[i % recentIdx.length]]
      } else {
        tpl = templates[olderIdx[i % olderIdx.length]]
      }
      reviewedAt = daysAgoIso(recentDays[i] ?? 2 + i * 6)
    } else {
      // resto: distribui os templates "antigos" do dia 60 ao ~500, ciclando.
      // Usa o índice global `i` (não i-RECENT_SLOTS) para nunca ficar negativo.
      const pool = olderIdx.length > 0 ? olderIdx : recentIdx
      tpl = templates[pool[i % pool.length]]
      const span = 440
      const denom = Math.max(count - RECENT_SLOTS, 1)
      reviewedAt = daysAgoIso(60 + Math.floor(((i - RECENT_SLOTS) / denom) * span))
    }

    const replied = i % 5 === 0
    return {
      source,
      external_id: `${prefix}${String(i + 1).padStart(3, '0')}`,
      author_name: author,
      rating: tpl.rating,
      text: tpl.text,
      language: 'pt-BR',
      reviewed_at: reviewedAt,
      existing_reply: replied ? tpl.reply || 'Obrigado pelo feedback!' : '',
      replied,
    }
  })
}

const BOTECO_AUTHORS = [
  'Pedro Henrique',
  'Juliana Costa',
  'Rafael Souza',
  'Camila Rocha',
  'Lucas Martins',
  'Bianca Alves',
  'Thiago Nunes',
  'Larissa Dias',
  'Gustavo Lima',
  'Patrícia Gomes',
  'Felipe Araújo',
  'Marina Ribeiro',
  'Bruno Carvalho',
  'Fernanda Melo',
  'Rodrigo Pinto',
  'Aline Ferreira',
  'Diego Barbosa',
  'Carla Mendes',
  'Vinícius Castro',
  'Talita Santos',
]

const BOTECO_TEMPLATES: ReviewTemplate[] = [
  {
    rating: 5,
    text: 'Melhor boteco de Brasília! Chopp sempre gelado e porção bem servida. Ambiente animado e equipe simpática.',
    reply: 'Valeu demais! Equipe do Boteco da Quadra.',
  },
  {
    rating: 4,
    text: 'Lugar muito bacana para reunir os amigos. O pastel é sensacional, só demora um pouco no atendimento nos dias cheios.',
  },
  {
    rating: 5,
    text: 'Pastel de feira gigante e gostoso! Cerveja trincando. Voltarei com certeza, recomendo!',
  },
  {
    rating: 3,
    text: 'Comida é boa mas a espera foi muito longa. Chegamos às 19h e só fomos servidos às 20h30.',
    recent: true,
  },
  {
    rating: 5,
    text: 'Ambiente descontraído, música ao vivo na sexta foi sensacional. Melhor happy hour da Asa Sul.',
  },
  {
    rating: 2,
    text: 'Barulhento demais, mesa suja, e o garçom demorou muito para atender. Precisa melhorar.',
    recent: true,
  },
  {
    rating: 4,
    text: 'Bom custo-benefício. Porção bem servida para o preço. Cerveja sempre gelada, recomendo.',
  },
  {
    rating: 5,
    text: 'O bolinho de costela é simplesmente o melhor de Brasília! Suco natural perfeito.',
  },
  {
    rating: 3,
    text: 'Lugar legal mas achei caro para o que oferece. A porção veio pequena pelo preço.',
  },
  {
    rating: 5,
    text: 'Atendimento impecável! O garçom Marcos foi super atencioso. Comida deliciosa e ambiente acolhedor.',
  },
  {
    rating: 4,
    text: 'Cerveja gelada, porção boa, mas a espera foi um pouco longa. No geral, vale a pena visitar.',
    recent: true,
  },
  {
    rating: 1,
    text: 'Demora absurda, pedido veio errado e ninguém resolveu. Péssima experiência, não volto mais.',
    recent: true,
  },
  {
    rating: 5,
    text: 'Perfeito para o happy hour com a galera do trabalho. Chopp barato e porção farta. Top!',
  },
  {
    rating: 4,
    text: 'Comida saborosa, preço justo. O ambiente é simples mas muito acolhedor. Recomendo.',
  },
  {
    rating: 5,
    text: 'Melhor boteco da região! A calabresa é maravilhosa e a caipirinha é divina. 10/10.',
  },
  {
    rating: 3,
    text: 'Ficou devendo no atendimento. Comida ok, mas o garçom parecia perdido. Espero que melhore.',
    recent: true,
  },
]

const STUDIO_AUTHORS = [
  'Amanda Reis',
  'Bruna Oliveira',
  'Cláudia Santos',
  'Daniela Souza',
  'Elaine Pereira',
  'Fabiana Costa',
  'Gabriela Lima',
  'Helena Alves',
  'Iris Martins',
  'Júlia Fernandes',
  'Karla Rocha',
  'Lúcia Almeida',
]

const STUDIO_TEMPLATES: ReviewTemplate[] = [
  {
    rating: 5,
    text: 'Corte perfeito! A Juliana entendeu exatamente o que eu queria. Ambiente limpo e agradável.',
  },
  {
    rating: 4,
    text: 'Gostei muito do serviço, mas esperei além do horário marcado. No final, o resultado compensou.',
  },
  {
    rating: 5,
    text: 'Melhor manicure da cidade! Minhas unhas duraram três semanas sem lascar. Super recomendo.',
  },
  {
    rating: 3,
    text: 'Serviço ok, mas o ambiente poderia ser mais limpo. Achei que o atendimento foi meio apressado.',
  },
  {
    rating: 5,
    text: 'Coloração ficou perfeita! Acertou o tom exato que eu queria. Equipe muito profissional.',
  },
  {
    rating: 2,
    text: 'Não gostei do corte. Tive que refazer em outro lugar. A profissional não tinha experiência suficiente.',
  },
  {
    rating: 5,
    text: 'Atendimento maravilhoso! Todas muito atenciosas e profissionais. Saí me sentindo uma rainha.',
  },
  {
    rating: 4,
    text: 'Bom salão, preço justo. O corte ficou bom, mas a recepção poderia ser mais organizada.',
  },
  {
    rating: 5,
    text: 'Design de sobrancelhas impecável! A Patrícia é uma artista. Já agendei minha próxima visita.',
  },
  {
    rating: 3,
    text: 'Demorou bastante para ser atendida, mas o resultado final foi bom. Precisam melhorar a pontualidade.',
  },
]

export const DEMO_BUSINESSES: DemoBusiness[] = [
  {
    name: 'Boteco da Quadra',
    vertical: 'bar-restaurante',
    address: 'Brasília',
    brand_voice: {
      tone: 'caloroso e informal',
      formality: '',
      language: '',
      notes: "assina 'equipe do Boteco'",
    },
    reviews: generate(BOTECO_TEMPLATES, BOTECO_AUTHORS, 94, ['google', 'ifood'], 'bq'),
  },
  {
    name: 'Studio Bella',
    vertical: 'salão de beleza',
    address: '',
    brand_voice: { tone: 'profissional e acolhedor', formality: '', language: '', notes: '' },
    reviews: generate(STUDIO_TEMPLATES, STUDIO_AUTHORS, 39, ['google', 'instagram'], 'sb'),
  },
  {
    name: 'Cantina do Chef',
    vertical: 'restaurante italiano',
    address: '',
    brand_voice: { tone: '', formality: '', language: '', notes: '' },
    reviews: [],
  },
]
