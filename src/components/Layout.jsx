import { Outlet, useLocation, Link } from 'react-router-dom'
import { Home, Wallet, Shield, FileText, User } from 'lucide-react'
import { motion } from 'framer-motion'

const navItems = [
  { path: '/',        icon: Home,     label: 'Home'    },
  { path: '/earnings',icon: Wallet,   label: 'Pay'     },
  { path: '/safety',  icon: Shield,   label: 'Safety'  },
  { path: '/reports', icon: FileText, label: 'Reports' },
  { path: '/profile', icon: User,     label: 'Profile' }
]

const Layout = () => {
  const location = useLocation()

  return (
    <div className="min-h-screen bg-dark pb-24">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-card border-b border-white/10">
        <div className="flex items-center justify-between px-5 py-4 max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <div className="flex gap-1">
              <div className="w-2 h-2 rounded-sm bg-primary" />
              <div className="w-2 h-2 rounded-sm bg-primary" />
            </div>
            <h1 className="text-2xl font-bold text-primary font-mono tracking-widest">GIGAID</h1>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-gray-500 tracking-wider uppercase text-[10px]">Live</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6 max-w-2xl">
        <Outlet />
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50">
        <div className="glass-card border-t border-white/10 px-1 py-2 max-w-2xl mx-auto">
          <div className="flex justify-around items-center">
            {navItems.map(item => {
              const isActive = location.pathname === item.path
              const Icon = item.icon
              return (
                <Link key={item.path} to={item.path}
                  className="relative flex flex-col items-center gap-0.5 py-1.5 px-3 rounded-xl transition-all duration-300">
                  {isActive && (
                    <motion.div layoutId="activeTab"
                      className="absolute inset-0 bg-primary/10 rounded-xl"
                      transition={{ type: 'spring', duration: 0.4 }} />
                  )}
                  <Icon size={19}
                    className={`relative z-10 transition-colors duration-300 ${isActive ? 'text-primary' : 'text-gray-500'}`} />
                  <span className={`relative z-10 text-[10px] font-medium transition-colors duration-300 ${isActive ? 'text-primary' : 'text-gray-500'}`}>
                    {item.label}
                  </span>
                  {isActive && (
                    <motion.div layoutId="indicator"
                      className="absolute -bottom-1 w-5 h-0.5 bg-primary rounded-full"
                      transition={{ type: 'spring', duration: 0.4 }} />
                  )}
                </Link>
              )
            })}
          </div>
        </div>
      </nav>
    </div>
  )
}

export default Layout
