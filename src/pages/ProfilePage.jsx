import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { User, Bell, Shield, Globe, HelpCircle, LogOut, Edit, X, ChevronRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const ComingSoonModal = ({ feature, onClose }) => (
  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
    className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6"
    onClick={onClose}>
    <motion.div initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.85, opacity: 0 }}
      className="glass-card p-8 max-w-sm w-full text-center relative"
      onClick={e => e.stopPropagation()}>
      <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors">
        <X size={18} />
      </button>
      <div className="text-5xl mb-4">🚧</div>
      <h3 className="text-xl font-bold text-white mb-2">{feature}</h3>
      <p className="text-gray-400 text-sm mb-6">This feature is under development and will be available in the next release.</p>
      <button onClick={onClose} className="btn-primary w-full">Got it</button>
    </motion.div>
  </motion.div>
)

const ProfilePage = () => {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [modal, setModal] = useState(null)

  const settings = [
    { icon: Bell, label: 'Notifications', desc: 'Manage alert preferences' },
    { icon: Shield, label: 'Privacy & Safety', desc: 'Data and security settings' },
    { icon: Globe, label: 'Language', desc: 'English (India)' },
    { icon: HelpCircle, label: 'Help & Support', desc: 'FAQs and contact us' }
  ]

  const handleLogout = async () => {
    if (window.confirm('Are you sure you want to logout?')) {
      setIsLoggingOut(true)
      try {
        await logout()
        navigate('/auth')
      } catch {
        alert('Failed to logout. Please try again.')
      } finally {
        setIsLoggingOut(false)
      }
    }
  }

  return (
    <div className="space-y-6">
      <AnimatePresence>
        {modal && <ComingSoonModal feature={modal} onClose={() => setModal(null)} />}
      </AnimatePresence>

      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold text-white mb-1">Profile</h1>
        <p className="text-gray-400 text-sm">Manage your account and preferences</p>
      </motion.div>

      {/* Profile Card */}
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="glass-card p-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-18 h-18 w-[72px] h-[72px] rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center">
                <User size={36} className="text-dark" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white mb-0.5">{user?.name || 'User'}</h2>
                <p className="text-gray-400 text-sm">{user?.email}</p>
                <p className="text-xs text-gray-600 mt-1">Member since {user?.joinedDate || 'Recently'}</p>
              </div>
            </div>
            <button onClick={() => setModal('Edit Profile')}
              className="p-2 rounded-lg bg-primary/10 border border-primary/30 text-primary hover:bg-primary/20 transition-colors">
              <Edit size={18} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Total Rides', value: user?.totalOrders || 0, icon: '🏍️' },
              { label: 'Total Earnings', value: `₹${user?.totalEarnings?.toLocaleString('en-IN') || 0}`, icon: '💰' },
              { label: 'City', value: user?.city || 'Not set', icon: '📍' },
              { label: 'Platform', value: user?.platform || 'Not set', icon: '🏢' }
            ].map((stat, idx) => (
              <div key={idx} className="bg-white/5 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-xl">{stat.icon}</span>
                  <span className="text-xs text-gray-500 uppercase tracking-wider">{stat.label}</span>
                </div>
                <div className="text-white font-bold">{stat.value}</div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Settings */}
      <div>
        <h3 className="text-lg font-bold text-white mb-3">Settings</h3>
        <div className="space-y-2">
          {settings.map((setting, idx) => {
            const Icon = setting.icon
            return (
              <motion.button key={idx} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.08 }} onClick={() => setModal(setting.label)}
                className="w-full glass-card-hover p-4 flex items-center gap-4 text-left">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Icon size={18} className="text-primary" />
                </div>
                <div className="flex-1">
                  <div className="text-white font-semibold text-sm">{setting.label}</div>
                  <div className="text-xs text-gray-500">{setting.desc}</div>
                </div>
                <ChevronRight size={16} className="text-gray-600" />
              </motion.button>
            )
          })}
        </div>
      </div>

      <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
        onClick={handleLogout} disabled={isLoggingOut}
        className="w-full glass-card p-4 flex items-center justify-center gap-3 text-danger border border-danger/20 hover:bg-danger/10 transition-all disabled:opacity-50">
        {isLoggingOut ? (
          <>
            <div className="w-4 h-4 border-2 border-danger border-t-transparent rounded-full animate-spin" />
            <span className="font-semibold text-sm">Logging out...</span>
          </>
        ) : (
          <>
            <LogOut size={18} />
            <span className="font-semibold text-sm">Logout</span>
          </>
        )}
      </motion.button>
    </div>
  )
}

export default ProfilePage
