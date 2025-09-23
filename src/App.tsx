import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Navigation from './components/Navigation'
import { Dashboard, Items, Systems, Prices, TradeRoutes } from './pages'
import { useAppStore } from './store'
import { useEffect } from 'react'
import { ToastProvider } from './components/ui/Toast'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes
      retry: (failureCount, error) => {
        // Don't retry on 4xx errors
        if (error && typeof error === 'object' && 'status' in error) {
          const status = (error as any).status
          if (status >= 400 && status < 500) return false
        }
        return failureCount < 3
      },
    },
  },
})

function App() {
  const { theme, sidebarCollapsed } = useAppStore()

  // Initialize theme on app load
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  // Handle online/offline status
  useEffect(() => {
    const handleOnline = () => useAppStore.getState().setOnline(true)
    const handleOffline = () => useAppStore.getState().setOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <Router>
          <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
            <Navigation />

            {/* Main content */}
            <div
              className={`transition-all duration-300 ${
                sidebarCollapsed ? 'lg:ml-0' : 'lg:ml-64'
              }`}
            >
              <main className="min-h-screen">
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/items" element={<Items />} />
                  <Route path="/systems" element={<Systems />} />
                  <Route path="/prices" element={<Prices />} />
                  <Route path="/trade-routes" element={<TradeRoutes />} />
                </Routes>
              </main>
            </div>
          </div>
        </Router>
      </ToastProvider>
    </QueryClientProvider>
  )
}

export default App
