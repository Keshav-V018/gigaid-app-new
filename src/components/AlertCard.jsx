import { motion } from 'framer-motion'
import { AlertTriangle, Info, Zap, X } from 'lucide-react'

const PRIORITY_CONFIG = {
  urgent: {
    border: 'border-l-danger',
    bg: 'bg-danger/5',
    badge: 'bg-danger/20 text-danger',
    icon: Zap,
    iconColor: 'text-danger',
    label: 'URGENT'
  },
  high: {
    border: 'border-l-warning',
    bg: 'bg-warning/5',
    badge: 'bg-warning/20 text-warning',
    icon: AlertTriangle,
    iconColor: 'text-warning',
    label: 'HIGH'
  },
  medium: {
    border: 'border-l-blue-400',
    bg: 'bg-blue-400/5',
    badge: 'bg-blue-400/20 text-blue-400',
    icon: Info,
    iconColor: 'text-blue-400',
    label: 'MEDIUM'
  }
}

const AlertCard = ({ alert, onDismiss, onAction }) => {
  const config = PRIORITY_CONFIG[alert.priority] || PRIORITY_CONFIG.medium
  const Icon = config.icon

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20, height: 0, marginBottom: 0 }}
      transition={{ duration: 0.25 }}
      className={`glass-card border-l-4 ${config.border} ${config.bg} p-4`}>

      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex-shrink-0">
          <Icon size={18} className={config.iconColor} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <h4 className="text-white font-bold text-sm">{alert.title}</h4>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${config.badge}`}>
              {config.label}
            </span>
          </div>
          <p className="text-gray-400 text-xs leading-relaxed mb-3">{alert.description}</p>

          <div className="flex items-center gap-2">
            {alert.actionLabel && alert.actionLabel !== 'DISMISS' && (
              <button
                onClick={() => onAction(alert.id, 'primary')}
                className="px-3 py-1.5 rounded-lg bg-primary text-dark text-xs font-bold hover:bg-primary-light transition-colors">
                {alert.actionLabel}
              </button>
            )}
            {alert.actionLabel2 && (
              <button
                onClick={() => onDismiss(alert.id)}
                className="px-3 py-1.5 rounded-lg bg-white/10 text-gray-300 text-xs font-semibold hover:bg-white/20 transition-colors">
                {alert.actionLabel2}
              </button>
            )}
            {(!alert.actionLabel2 || alert.actionLabel === 'DISMISS') && (
              <button
                onClick={() => onDismiss(alert.id)}
                className="px-3 py-1.5 rounded-lg bg-white/10 text-gray-300 text-xs font-semibold hover:bg-white/20 transition-colors">
                Dismiss
              </button>
            )}
          </div>
        </div>

        <button onClick={() => onDismiss(alert.id)}
          className="text-gray-600 hover:text-gray-300 transition-colors flex-shrink-0 mt-0.5">
          <X size={15} />
        </button>
      </div>
    </motion.div>
  )
}

export default AlertCard
