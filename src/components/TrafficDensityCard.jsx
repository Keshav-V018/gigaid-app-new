import { motion } from 'framer-motion'
import { Navigation } from 'lucide-react'

const TrafficDensityCard = ({ severity = 'moderate', roadSegment = 'MG Road Segment' }) => {
  // Generate random network pattern for traffic visualization
  const generateNetworkLines = () => {
    const lines = []
    for (let i = 0; i < 20; i++) {
      lines.push({
        id: i,
        x1: Math.random() * 100,
        y1: Math.random() * 100,
        x2: Math.random() * 100,
        y2: Math.random() * 100,
        opacity: Math.random() * 0.5 + 0.2
      })
    }
    return lines
  }
  
  const networkLines = generateNetworkLines()
  
  const getSeverityColor = (severity) => {
    switch(severity) {
      case 'low': return '#00ff9f'
      case 'moderate': return '#ffa502'
      case 'high': return '#ff4757'
      default: return '#ffa502'
    }
  }
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="glass-card p-6 relative overflow-hidden"
    >
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-warning/5 to-transparent"></div>
      
      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-center gap-2 mb-4">
          <Navigation className="text-warning" size={20} />
          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">
            Route Analysis
          </h3>
        </div>
        
        <h2 className="text-2xl font-bold text-white mb-4">Traffic Density</h2>
        
        {/* Map visualization */}
        <div className="relative h-48 rounded-xl overflow-hidden bg-gradient-to-br from-dark-card to-dark border border-white/5 mb-4">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            {/* Grid background */}
            <defs>
              <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="0.5"/>
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#grid)" />
            
            {/* Network lines */}
            {networkLines.map((line) => (
              <motion.line
                key={line.id}
                x1={line.x1}
                y1={line.y1}
                x2={line.x2}
                y2={line.y2}
                stroke={getSeverityColor(severity)}
                strokeWidth="0.3"
                opacity={line.opacity}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 2, delay: line.id * 0.1 }}
              />
            ))}
            
            {/* Hotspot indicators */}
            {[30, 60, 80].map((x, i) => (
              <motion.circle
                key={i}
                cx={x}
                cy={30 + i * 20}
                r="2"
                fill={getSeverityColor(severity)}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ 
                  scale: [1, 1.5, 1],
                  opacity: [0.5, 1, 0.5]
                }}
                transition={{ 
                  duration: 2,
                  delay: i * 0.3,
                  repeat: Infinity 
                }}
              />
            ))}
          </svg>
          
          {/* Overlay info */}
          <div className="absolute top-3 left-3 glass-card px-3 py-1.5">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full animate-pulse`} 
                   style={{ backgroundColor: getSeverityColor(severity) }}></div>
              <span className="text-xs font-bold text-white uppercase">{severity} density</span>
            </div>
          </div>
        </div>
        
        {/* Road segment info */}
        <div className="glass-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-400 uppercase mb-1">Severe Congestion</div>
              <div className="text-lg font-bold text-white">{roadSegment}</div>
            </div>
            <div className="px-3 py-1 rounded-full bg-danger/20 border border-danger/30">
              <span className="text-xs font-bold text-danger uppercase">Avoid</span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default TrafficDensityCard
