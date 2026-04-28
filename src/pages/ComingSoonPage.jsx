import { motion } from 'framer-motion'
import { useNavigate, useLocation } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

const PAGE_META = {
  '/reports': { icon: '📝', title: 'Report an Issue', desc: 'Submit road hazards, unfair payouts, or platform issues. Coming soon.' },
  '/routes': { icon: '🗺️', title: 'Route Tracker', desc: 'View optimised delivery routes, traffic overlays, and heat maps. Coming soon.' },
  '/community': { icon: '💬', title: 'Community', desc: 'Connect with fellow gig workers, share tips, and organise collectively. Coming soon.' }
}

const ComingSoonPage = () => {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const meta = PAGE_META[pathname] || { icon: '🚧', title: 'Coming Soon', desc: 'This page is under construction.' }

  return (
    <div className="min-h-screen bg-dark flex flex-col items-center justify-center p-8 text-center">
      <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', damping: 15 }} className="glass-card p-10 max-w-sm w-full">
        <div className="text-6xl mb-5">{meta.icon}</div>
        <h2 className="text-2xl font-bold text-white mb-3">{meta.title}</h2>
        <p className="text-gray-400 text-sm mb-8">{meta.desc}</p>
        <motion.button onClick={() => navigate('/')} whileTap={{ scale: 0.95 }}
          className="btn-primary w-full flex items-center justify-center gap-2">
          <ArrowLeft size={16} />
          Back to Home
        </motion.button>
      </motion.div>
    </div>
  )
}

export default ComingSoonPage
