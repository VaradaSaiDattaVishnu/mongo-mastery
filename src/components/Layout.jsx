import { Outlet, Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Database, Home, BookOpen, Terminal, ChevronRight } from 'lucide-react'

function Layout() {
  const location = useLocation()
  const pathParts = location.pathname.split('/').filter(Boolean)

  return (
    <div className="min-h-screen bg-forge-bg">
      {/* Top nav */}
      <nav className="sticky top-0 z-50 border-b border-forge-border bg-forge-bg/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 text-ink-primary no-underline hover:text-mongo-neon transition-colors">
            <div className="w-8 h-8 rounded-lg bg-mongo-green flex items-center justify-center">
              <Database size={16} className="text-white" />
            </div>
            <span className="font-semibold text-sm tracking-tight">Mongo Mastery</span>
          </Link>

          {/* Breadcrumb */}
          {pathParts.length > 0 && (
            <div className="flex items-center gap-1.5 text-xs text-ink-tertiary">
              <Link to="/" className="hover:text-ink-secondary transition-colors">
                <Home size={13} />
              </Link>
              {pathParts.map((part, i) => (
                <span key={i} className="flex items-center gap-1.5">
                  <ChevronRight size={11} />
                  <span className={i === pathParts.length - 1 ? 'text-ink-secondary' : ''}>
                    {part.replace(/-/g, ' ')}
                  </span>
                </span>
              ))}
            </div>
          )}

          <div className="flex items-center gap-3">
            <span className="badge badge-green">
              <Terminal size={11} />
              v1.0
            </span>
          </div>
        </div>
      </nav>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <Outlet />
        </motion.div>
      </main>
    </div>
  )
}

export default Layout
