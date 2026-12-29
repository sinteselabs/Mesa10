import { createContext, useContext, useEffect, useState, ReactNode } from 'react'

interface SkipCloudContextType {
  isInitialized: boolean
  user: { id: string; name: string } | null
}

const SkipCloudContext = createContext<SkipCloudContextType>({ isInitialized: false, user: null })

export function SkipCloudProvider({ children }: { children: ReactNode }) {
  const [isInitialized, setIsInitialized] = useState(false)
  const [user, setUser] = useState<{ id: string; name: string } | null>(null)

  useEffect(() => {
    // Simulate Skip Cloud Auth & Database Initialization
    const init = async () => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      setIsInitialized(true)
      setUser({ id: '1', name: 'Usuário Mesa 10' })
    }
    init()
  }, [])

  return (
    <SkipCloudContext.Provider value={{ isInitialized, user }}>
      {children}
    </SkipCloudContext.Provider>
  )
}

export const useSkipCloud = () => useContext(SkipCloudContext)
