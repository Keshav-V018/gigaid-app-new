import { motion } from 'framer-motion'
import { Clock, Battery, BatteryLow, BatteryWarning } from 'lucide-react'

const LEVEL_CONFIG = {
  low: {
    color: 'text-primary',
    barColor: 'bg-primary',
    bg: 'bg-primary/10',
    border: 'border-primary/20',
    icon: Battery,
    label: 'LOW FATIGUE',
    emoji: '✅',
    percent: 25
  },
  medium: {
    color: 'text-warning',
    barColor: 'bg-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/20',
    icon: BatteryLow,
    label: 'MEDIUM FATIGUE',
    emoji: '⚠️',
    percent: 60
  },
  high: {
    color: 'text-danger',
    barColor: 'bg-danger',
    bg: 'bg-danger/10',
    border: 'border-danger/20',
    icon: BatteryWarning,
    label: 'HIGH FATIGUE',
    emoji: '🔴',
    percent: 90
  }
}

const FatigueCard = ({ level = 'low', hours = 0, recommendation = '' }) => {
  const config = LEVEL_CONFIG[level] || LEVEL_CONFIG.low
  const Icon = config.icon

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`glass-card p-5 border ${config.border} ${config.bg}`}>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Icon size={22} className={config.color} />
          <div>
            <h3 className="text-white font-bold text-base">Fatigue Monitor</h3>
            <p className="text-xs text-gray-500">{hours}h worked today</p>
          </div>
        </div>
        <div className={`px-3 py-1 rounded-full text-xs font-bold ${config.color} ${config.bg} border ${config.border}`}>
          {config.emoji} {config.label}
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2.5 bg-white/10 rounded-full overflow-hidden mb-4">
        <motion.div
          className={`h-full rounded-full ${config.barColor}`}
          initial={{ width: 0 }}
          animate={{ width: `${config.percent}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }} />
      </div>

      {/* Hours markers */}
      <div className="flex justify-between text-xs text-gray-600 mb-4">
        {[0, 3, 6, 9, 12].map(h => (
          <div key={h} className="flex flex-col items-center gap-1">
            <div className={`w-0.5 h-2 rounded-full ${hours >= h ? config.barColor : 'bg-white/20'}`} />
            <span>{h}h</span>
          </div>
        ))}
      </div>

      {recommendation && (
        <div className={`p-3 rounded-xl ${config.bg} border ${config.border}`}>
          <div className="flex items-start gap-2">
            <Clock size={14} className={`${config.color} mt-0.5 flex-shrink-0`} />
            <p className={`text-xs ${config.color} leading-relaxed`}>{recommendation}</p>
          </div>
        </div>
      )}
    </motion.div>
  )
}

export default FatigueCard
