import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from '@/hooks/use-auth'
import { BusinessStoreProvider } from '@/stores/use-business-store'
import { ProtectedRoute } from '@/components/ProtectedRoute'

import Index from './pages/Index'
import Avaliacoes from './pages/Avaliacoes'
import Configuracoes from './pages/Configuracoes'
import NotFound from './pages/NotFound'
import Login from './pages/Login'
import Signup from './pages/Signup'
import { Layout } from './components/Layout'
import Analise from './pages/Analise'
import AnaliseProcessando from './pages/AnaliseProcessando'

const App = () => (
  <AuthProvider>
    <BusinessStoreProvider>
      <BrowserRouter>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route path="/" element={<Index />} />
                <Route path="/avaliacoes" element={<Avaliacoes />} />
                <Route path="/analise" element={<Analise />} />
                <Route path="/analise/processando/:id" element={<AnaliseProcessando />} />
                <Route path="/configuracoes" element={<Configuracoes />} />
              </Route>
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </TooltipProvider>
      </BrowserRouter>
    </BusinessStoreProvider>
  </AuthProvider>
)

export default App
