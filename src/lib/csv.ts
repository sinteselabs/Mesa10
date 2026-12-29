export interface ParsedReview {
  source: string
  external_id: string
  author_name: string
  rating: number
  text: string
  language: string
  reviewed_at: string
  existing_reply: string
  replied: boolean
}

export interface CsvParseResult {
  reviews: ParsedReview[]
  errors: string[]
  totalRows: number
}

const REQUIRED_COLUMNS = [
  'source',
  'external_id',
  'author_name',
  'rating',
  'text',
  'language',
  'reviewed_at',
  'existing_reply',
  'replied',
] as const

function tokenizeCsv(text: string): string[][] {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1)
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  let i = 0
  while (i < text.length) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 2
        } else {
          inQuotes = false
          i++
        }
      } else {
        field += c
        i++
      }
    } else {
      if (c === '"') {
        inQuotes = true
        i++
      } else if (c === ',') {
        row.push(field)
        field = ''
        i++
      } else if (c === '\n') {
        row.push(field)
        field = ''
        rows.push(row)
        row = []
        i++
      } else if (c === '\r') {
        i++
      } else {
        field += c
        i++
      }
    }
  }
  if (field || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

function parseBooleanValue(val: string): boolean {
  return ['true', '1', 'yes', 'sim', 'verdadeiro'].includes(val.toLowerCase().trim())
}

function parseRatingValue(val: string): number | null {
  const num = Number(val.trim())
  if (Number.isNaN(num) || num < 1 || num > 5) return null
  return num
}

export function parseCsv(text: string): CsvParseResult {
  const rows = tokenizeCsv(text)
  const errors: string[] = []

  if (rows.length === 0) {
    return { reviews: [], errors: ['Arquivo CSV vazio.'], totalRows: 0 }
  }

  const headers = rows[0].map((h) => h.trim().toLowerCase())
  const missingCols = REQUIRED_COLUMNS.filter((col) => !headers.includes(col))

  if (missingCols.length > 0) {
    return {
      reviews: [],
      errors: [`Colunas obrigatórias ausentes: ${missingCols.join(', ')}`],
      totalRows: 0,
    }
  }

  const colIndex: Record<string, number> = {}
  headers.forEach((h, i) => {
    colIndex[h] = i
  })

  const reviews: ParsedReview[] = []

  for (let r = 1; r < rows.length; r++) {
    const cells = rows[r]
    if (cells.length === 1 && cells[0].trim() === '') continue

    const get = (col: string) => (cells[colIndex[col]] ?? '').trim()

    if (!get('source') || !get('external_id')) {
      errors.push(`Linha ${r + 1}: source e external_id são obrigatórios.`)
      continue
    }

    const rating = parseRatingValue(get('rating'))
    if (rating === null) {
      errors.push(
        `Linha ${r + 1}: rating inválido ("${get('rating')}"). Deve ser um número de 1 a 5.`,
      )
      continue
    }

    reviews.push({
      source: get('source'),
      external_id: get('external_id'),
      author_name: get('author_name'),
      rating,
      text: get('text'),
      language: get('language'),
      reviewed_at: get('reviewed_at'),
      existing_reply: get('existing_reply'),
      replied: parseBooleanValue(get('replied')),
    })
  }

  return { reviews, errors, totalRows: rows.length - 1 }
}
