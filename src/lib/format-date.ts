export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Data indisponível'
  try {
    const date = new Date(dateStr)
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return 'Data indisponível'
  }
}
