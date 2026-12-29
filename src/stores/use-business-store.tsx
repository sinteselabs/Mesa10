import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import pb from '@/lib/pocketbase/client'
import { getBusinesses } from '@/services/business'
import { useRealtime } from '@/hooks/use-realtime'
import type { Business } from '@/types/collections'

interface BusinessStoreContextType {
  businesses: Business[]
  activeBusiness: Business | null
  setActiveBusiness: (business: Business) => void
  refreshBusinesses: () => Promise<void>
  loading: boolean
}

const BusinessStoreContext = createContext<BusinessStoreContextType | undefined>(undefined)

export function BusinessStoreProvider({ children }: { children: ReactNode }) {
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [activeBusiness, setActiveBusinessState] = useState<Business | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshBusinesses = async () => {
    if (!pb.authStore.isValid) {
      setBusinesses([])
      setActiveBusinessState(null)
      setLoading(false)
      return
    }
    try {
      const list = await getBusinesses()
      setBusinesses(list)
      setActiveBusinessState((prev) => {
        if (prev && list.some((b) => b.id === prev.id)) {
          return list.find((b) => b.id === prev.id) || prev
        }
        const storedId = localStorage.getItem('activeBusinessId')
        if (storedId) {
          const found = list.find((b) => b.id === storedId)
          if (found) return found
        }
        return list[0] || null
      })
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refreshBusinesses()
    const unsubscribe = pb.authStore.onChange(() => {
      refreshBusinesses()
    })
    return () => {
      unsubscribe()
    }
  }, [])

  useRealtime('business', () => {
    refreshBusinesses()
  })

  const setActiveBusiness = (business: Business) => {
    localStorage.setItem('activeBusinessId', business.id)
    setActiveBusinessState(business)
  }

  return (
    <BusinessStoreContext.Provider
      value={{ businesses, activeBusiness, setActiveBusiness, refreshBusinesses, loading }}
    >
      {children}
    </BusinessStoreContext.Provider>
  )
}

function useBusinessStore() {
  const ctx = useContext(BusinessStoreContext)
  if (!ctx) throw new Error('useBusinessStore must be used within BusinessStoreProvider')
  return ctx
}

export default useBusinessStore
