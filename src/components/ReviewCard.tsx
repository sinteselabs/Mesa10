import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { StarRating } from '@/components/StarRating'
import { ReviewReplySection } from '@/components/ReviewReplySection'
import { ReviewEditDialog } from '@/components/ReviewEditDialog'
import { ReviewDeleteDialog } from '@/components/ReviewDeleteDialog'
import { formatDate } from '@/lib/format-date'
import type { Review } from '@/types/collections'
import { CheckCircle2, Clock, MessageCircle, MoreVertical, Pencil, Trash2 } from 'lucide-react'

const sourceLabels: Record<string, string> = {
  google: 'Google',
  ifood: 'iFood',
  booking: 'Booking',
  tripadvisor: 'TripAdvisor',
  instagram: 'Instagram',
}

export function ReviewCard({ review, onModified }: { review: Review; onModified?: () => void }) {
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const initials = (review.author_name || '?')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow duration-200">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Avatar className="w-10 h-10 shrink-0">
            <AvatarFallback className="bg-accent text-foreground/70 text-xs font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="font-semibold text-foreground text-sm truncate">
                {review.author_name || 'Anônimo'}
              </span>
              {review.source && (
                <Badge variant="secondary" className="text-[10px] font-medium px-1.5 py-0">
                  {sourceLabels[review.source.toLowerCase()] || review.source}
                </Badge>
              )}
              {review.replied ? (
                <Badge className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/10 text-[10px] font-medium px-1.5 py-0 gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Respondida
                </Badge>
              ) : (
                <Badge className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/10 text-[10px] font-medium px-1.5 py-0 gap-1">
                  <Clock className="w-3 h-3" />
                  Pendente
                </Badge>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="ml-auto h-7 w-7 p-0">
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setEditOpen(true)}>
                    <Pencil className="w-3.5 h-3.5 mr-2" />
                    Editar
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setDeleteOpen(true)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-2" />
                    Excluir
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <div className="flex items-center gap-2 mb-2">
              <StarRating rating={review.rating} />
              <span className="text-xs text-muted-foreground">
                {formatDate(review.reviewed_at)}
              </span>
            </div>
            {review.text && (
              <p className="text-base text-foreground/80 leading-relaxed line-clamp-4">
                {review.text}
              </p>
            )}
            {review.existing_reply && (
              <div className="mt-2 p-2.5 rounded-lg bg-accent/50 border border-border">
                <div className="flex items-center gap-1.5 mb-1">
                  <MessageCircle className="w-3 h-3 text-muted-foreground" />
                  <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                    Resposta existente
                  </span>
                </div>
                <p className="text-xs text-foreground/70 leading-relaxed line-clamp-3">
                  {review.existing_reply}
                </p>
              </div>
            )}
            <ReviewReplySection review={review} />
          </div>
        </div>
      </CardContent>
      <ReviewEditDialog
        review={review}
        open={editOpen}
        onOpenChange={setEditOpen}
        onSaved={() => onModified?.()}
      />
      <ReviewDeleteDialog
        reviewId={review.id}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDeleted={() => onModified?.()}
      />
    </Card>
  )
}
