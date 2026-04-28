// WeatherCard - kept for backward compatibility, wraps the inline weather display
import { motion } from 'framer-motion'
import { Wind, Eye, Droplets } from 'lucide-react'

const WeatherCard = ({ weather }) => {
  if (!weather) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-5">
      <h3 className="text-lg font-bold text-white mb-4">Live Weather</h3>
      <div className="flex items-center gap-4 mb-4">
        <span className="text-4xl">{weather.icon || '🌤️'}</span>
        <div>
          <div className="text-3xl font-bold text-white">{weather.temperature}°C</div>
          <div className="text-sm text-gray-400">{weather.condition}</div>
          <div className="text-xs text-gray-600">📍 {weather.city}</div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: Wind, label: 'Wind', value: weather.windSpeed },
          { icon: Eye, label: 'Visibility', value: weather.visibility },
          { icon: Droplets, label: 'Humidity', value: `${weather.humidity}%` }
        ].map(({ icon: Icon, label, value }, i) => (
          <div key={i} className="bg-white/5 rounded-xl p-3 text-center">
            <Icon size={14} className="text-primary mx-auto mb-1" />
            <div className="text-white font-semibold text-sm">{value}</div>
            <div className="text-xs text-gray-500">{label}</div>
          </div>
        ))}
      </div>
    </motion.div>
  )
}

export default WeatherCard
