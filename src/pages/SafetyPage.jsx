import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RefreshCw, Brain, Wind, Droplets, Eye, Thermometer } from 'lucide-react'
import FatigueCard from '../components/FatigueCard'
import SOSButton from '../components/SOSButton'
import AlertCard from '../components/AlertCard'
import { fetchWeather, generateSafetyAdvice } from '../services/weatherService'
import { getRides } from '../services/earningsService'
import { useAuth } from '../context/AuthContext'

const SafetyPage = () => {
  const { user } = useAuth()
  const [weather, setWeather] = useState(null)
  const [weatherLoading, setWeatherLoading] = useState(true)
  const [aiAdvice, setAiAdvice] = useState(null)
  const [adviceLoading, setAdviceLoading] = useState(false)
  const [hoursWorked, setHoursWorked] = useState(0)
  const [alerts, setAlerts] = useState([
    {
      id: 1, type: 'fatigue',
      title: 'Fatigue Threshold Warning',
      description: 'You have been on the road for extended hours. System recommends a mandatory 15-minute rest break to maintain safe operating status.',
      priority: 'urgent', actionLabel: 'ACCEPT BREAK', actionLabel2: 'DISMISS'
    },
    {
      id: 2, type: 'traffic',
      title: 'Accident Alert – MG Road',
      description: 'Multi-vehicle collision reported 2.4km ahead. Expected delay: ~22 mins. Consider alternate route via Residency Road.',
      priority: 'medium', actionLabel: 'DISMISS', actionLabel2: null
    }
  ])

  const loadWeather = useCallback(async () => {
    setWeatherLoading(true)
    try {
      const city = user?.city || 'Bengaluru'
      const data = await fetchWeather(city)
      setWeather(data)

      // If it's raining, auto-add weather alert
      if (data.isRaining) {
        setAlerts(prev => {
          const hasWeatherAlert = prev.some(a => a.type === 'weather')
          if (!hasWeatherAlert) {
            return [{
              id: Date.now(), type: 'weather',
              title: `${data.isStormy ? 'Thunderstorm' : 'Rain'} Warning – ${data.city}`,
              description: `${data.condition} with ${data.windSpeed} wind. Visibility: ${data.visibility}. Reduce speed and stay alert.`,
              priority: data.isStormy ? 'urgent' : 'high',
              actionLabel: 'UNDERSTOOD', actionLabel2: 'DISMISS'
            }, ...prev]
          }
          return prev
        })
      }
    } catch (err) {
      console.error('Weather load failed:', err)
    } finally {
      setWeatherLoading(false)
    }
  }, [user?.city])

  const loadHoursWorked = useCallback(async () => {
    if (!user?.id) return
    try {
      const rides = await getRides(user.id)
      // Estimate hours: count rides today, ~30min per ride
      const today = new Date().toDateString()
      const todayRides = rides.filter(r => new Date(r.createdAt).toDateString() === today)
      setHoursWorked(parseFloat((todayRides.length * 0.5 + 1).toFixed(1)))
    } catch { /* ignore */ }
  }, [user?.id])

  const loadAdvice = useCallback(async (currentWeather, currentHours) => {
    setAdviceLoading(true)
    try {
      const result = await generateSafetyAdvice(currentHours || hoursWorked, currentWeather || weather)
      setAiAdvice(result)
    } catch (err) {
      console.error('Advice failed:', err)
    } finally {
      setAdviceLoading(false)
    }
  }, [hoursWorked, weather])

  useEffect(() => {
    loadWeather()
    loadHoursWorked()
  }, [loadWeather, loadHoursWorked])

  useEffect(() => {
    if (weather !== null) {
      loadAdvice(weather, hoursWorked)
    }
  }, [weather, hoursWorked]) // eslint-disable-line

  const getFatigueLevel = () => {
    if (hoursWorked > 9) return 'high'
    if (hoursWorked > 6) return 'medium'
    return 'low'
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold text-white mb-1">Safety Dashboard</h1>
        <p className="text-gray-400 text-sm">Live monitoring · AI-powered alerts</p>
      </motion.div>

      {/* Live Weather Card */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-white">Live Weather</h3>
          <button onClick={loadWeather}
            className="p-1.5 rounded-lg bg-white/5 text-gray-400 hover:text-primary transition-colors">
            <RefreshCw size={15} className={weatherLoading ? 'animate-spin' : ''} />
          </button>
        </div>
        {weatherLoading ? (
          <div className="flex items-center gap-3 text-gray-500">
            <RefreshCw size={16} className="animate-spin" />
            <span className="text-sm">Fetching weather...</span>
          </div>
        ) : weather ? (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <span className="text-4xl">{weather.icon}</span>
                  <div>
                    <div className="text-3xl font-bold text-white">{weather.temperature}°C</div>
                    <div className="text-sm text-gray-400">{weather.condition}</div>
                  </div>
                </div>
                <div className="text-xs text-gray-500">📍 {weather.city}</div>
              </div>
              <div className={`px-3 py-1.5 rounded-full text-xs font-bold ${weather.isStormy ? 'bg-danger/20 text-danger' : weather.isRaining ? 'bg-warning/20 text-warning' : 'bg-primary/20 text-primary'}`}>
                {weather.isStormy ? '⛈️ STORM' : weather.isRaining ? '🌧️ RAINING' : '✅ CLEAR'}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: Wind, label: 'Wind', value: weather.windSpeed },
                { icon: Eye, label: 'Visibility', value: weather.visibility },
                { icon: Droplets, label: 'Humidity', value: `${weather.humidity}%` }
              ].map(({ icon: Icon, label, value }, i) => (
                <div key={i} className="bg-white/5 rounded-xl p-3 text-center">
                  <Icon size={16} className="text-primary mx-auto mb-1" />
                  <div className="text-white font-semibold text-sm">{value}</div>
                  <div className="text-xs text-gray-500">{label}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-gray-500 text-sm">Weather unavailable</p>
        )}
      </motion.div>

      {/* AI Safety Advice */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="glass-card p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Brain size={18} className="text-primary" />
            <h3 className="text-lg font-bold text-white">AI Safety Advisor</h3>
          </div>
          <button onClick={() => loadAdvice(weather, hoursWorked)}
            className="p-1.5 rounded-lg bg-white/5 text-gray-400 hover:text-primary transition-colors">
            <RefreshCw size={15} className={adviceLoading ? 'animate-spin' : ''} />
          </button>
        </div>

        {/* Hours Input */}
        <div className="flex items-center gap-3 mb-4 p-3 bg-white/5 rounded-xl">
          <Thermometer size={16} className="text-yellow-400 flex-shrink-0" />
          <div className="flex-1">
            <div className="text-xs text-gray-400 mb-1">Hours worked today (adjust for accurate advice)</div>
            <input type="range" min={0} max={14} step={0.5} value={hoursWorked}
              onChange={e => setHoursWorked(parseFloat(e.target.value))}
              className="w-full accent-primary" />
          </div>
          <div className="text-primary font-bold text-sm w-12 text-right">{hoursWorked}h</div>
        </div>

        {adviceLoading ? (
          <div className="flex items-center gap-3 text-gray-500 p-3">
            <RefreshCw size={16} className="animate-spin text-primary" />
            <span className="text-sm">Analyzing conditions...</span>
          </div>
        ) : aiAdvice ? (
          <div className="p-4 rounded-xl bg-primary/5 border border-primary/20">
            <p className="text-white text-sm leading-relaxed">{aiAdvice.advice}</p>
            <div className="flex items-center gap-2 mt-3">
              <div className={`w-1.5 h-1.5 rounded-full ${aiAdvice.source === 'gemini' ? 'bg-blue-400' : 'bg-primary'}`} />
              <span className="text-xs text-gray-500">
                {aiAdvice.source === 'gemini' ? 'Powered by Gemini AI' : 'Powered by GigAid Safety Engine'}
              </span>
            </div>
          </div>
        ) : (
          <p className="text-gray-500 text-sm">Click refresh to generate safety advice</p>
        )}
      </motion.div>

      {/* Fatigue Card */}
      <FatigueCard level={getFatigueLevel()} hours={hoursWorked}
        recommendation={hoursWorked > 6 ? 'Recommend a 15-min hydration break.' : 'You are well within safe working hours.'} />

      {/* SOS Button */}
      <SOSButton />

      {/* Alerts */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">Active Alerts</h2>
          {alerts.length > 0 && (
            <div className="px-3 py-1 rounded-full bg-danger/20 text-danger text-xs font-bold">
              {alerts.length} active
            </div>
          )}
        </div>
        <div className="space-y-3">
          <AnimatePresence>
            {alerts.map(alert => (
              <AlertCard key={alert.id} alert={alert}
                onDismiss={id => setAlerts(prev => prev.filter(a => a.id !== id))}
                onAction={(id) => setAlerts(prev => prev.filter(a => a.id !== id))} />
            ))}
          </AnimatePresence>
          {alerts.length === 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="glass-card p-8 text-center">
              <div className="text-4xl mb-3">✅</div>
              <h3 className="text-lg font-bold text-white mb-1">All Clear!</h3>
              <p className="text-gray-400 text-sm">No active alerts at this time</p>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}

export default SafetyPage
