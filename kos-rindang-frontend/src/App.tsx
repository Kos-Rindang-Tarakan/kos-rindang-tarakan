import { useEffect, useRef } from 'react'
import { AppRoutes } from './routes/AppRoutes.tsx'
import { runStartupHealthCheck } from './services/healthService.ts'

export function App() {
  const hasCheckedHealthRef = useRef(false)

  useEffect(() => {
    if (hasCheckedHealthRef.current) return
    hasCheckedHealthRef.current = true
    void runStartupHealthCheck()
  }, [])

  return <AppRoutes />
}

export default App
