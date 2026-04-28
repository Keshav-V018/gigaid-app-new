import { motion } from 'framer-motion'
import { TrendingUp } from 'lucide-react'

const SafetyScoreCard = ({ score = 92, description = 'Excellent braking & speed management' }) => {
  const circumference = 2 * Math.PI * 80
  const strokeDashoffset = circumference - (score / 100) * circumference
  
  const getScoreColor = (score) => {
    if (score >= 80) return '#00ff9f'
    if (score >= 60) return '#ffa502'
    return '#ff4757'
  }
  
  const scoreColor = getScoreColor(score)
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      className="glass-card p-6 relative overflow-hidden"
    >
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent"></div>
      
      <div className="relative z-10">
        <div className="flex items-center justify-center mb-6">
          {/* Circular progress */}
          <div className="relative w-48 h-48">
            <svg className="transform -rotate-90 w-48 h-48">
              {/* Background circle */}
              <circle
                cx="96"
                cy="96"
                r="80"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="16"
                fill="none"
              />
              {/* Progress circle */}
              <motion.circle
                cx="96"
                cy="96"
                r="80"
                stroke={scoreColor}
                strokeWidth="16"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 1.5, ease: 'easeInOut' }}
                style={{
                  filter: `drop-shadow(0 0 10px ${scoreColor})`
                }}
              />
            </svg>
            
            {/* Center content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <motion.div
                className="text-6xl font-bold mb-1"
                style={{ color: scoreColor }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.5, type: 'spring', stiffness: 200 }}
              >
                {score}
              </motion.div>
              <div className="text-sm text-gray-400 uppercase tracking-wider">
                Safety Score
              </div>
            </div>
          </div>
        </div>
        
        {/* Title */}
        <h2 className="text-2xl font-bold text-white mb-2 text-center">
          Daily Safety Rating
        </h2>
        
        {/* Description */}
        <p className="text-sm text-gray-400 text-center mb-4">
          {description}
        </p>
        
        {/* View log button */}
        <button className="w-full btn-primary flex items-center justify-center gap-2">
          <span>VIEW FULL LOG</span>
          <TrendingUp size={16} />
        </button>
      </div>
    </motion.div>
  )
}

export default SafetyScoreCard
