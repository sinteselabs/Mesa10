import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, Star, Sparkles, Settings } from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/', label: 'Início', icon: LayoutDashboard },
  { to: '/analise', label: 'Análise', icon: Sparkles },
  { to: '/avaliacoes', label: 'Avaliações', icon: Star },
  { to: '/configuracoes', label: 'Ajustes', icon: Settings },
]

export function BottomNav() {
  const location = useLocation()
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 pb-safe lg:hidden">
      {navItems.map((item) => {
        const active = location.pathname === item.to
        return (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 py-2 px-3 min-h-[56px] min-w-[44px] transition-colors duration-200',
              active ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <item.icon
              className={cn('h-5 w-5 transition-transform duration-200', active && 'scale-110')}
            />
            <span className="text-[10px] font-medium">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
