import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { TrendingUp, Clock, DollarSign, Package, Plus, FileText, Map, MessageSquare } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useAuth } from '../context/AuthContext'
import { getRides, computeStats, buildWeeklyChartData } from '../services/earningsService'

const HomePage = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [stats, setStats] = useState({ totalEarnings: 0, totalDistance: 0, avgPerKm: 0, totalRides: 0 })
  const [weeklyData, setWeeklyData] = useState([
    { day: 'Mon', earnings: 0 }, { day: 'Tue', earnings: 0 }, { day: 'Wed', earnings: 0 },
    { day: 'Thu', earnings: 0 }, { day: 'Fri', earnings: 0 }, { day: 'Sat', earnings: 0 }, { day: 'Sun', earnings: 0 }
  ])

  const loadData = useCallback(async () => {
    if (!user?.id) return
    try {
      const rides = await getRides(user.id)
      setStats(computeStats(rides))
      setWeeklyData(buildWeeklyChartData(rides))
    } catch (err) {
      console.error('Failed to load home data:', err)
    }
  }, [user?.id])

  useEffect(() => { loadData() }, [loadData])

  const quickActions = [
    { label: 'Add Ride', icon: Plus, color: 'from-primary to-primary-dark', action: () => navigate('/earnings') },
    { label: 'Report Issue', icon: FileText, color: 'from-danger to-danger-dark', action: () => navigate('/reports') },
    { label: 'View Routes', icon: Map, color: 'from-blue-500 to-blue-600', action: () => navigate('/routes') },
    { label: 'Community', icon: MessageSquare, color: 'from-purple-500 to-purple-600', action: () => navigate('/community') }
  ]

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload?.length) {
      return (
        <div className="glass-card p-3 text-sm">
          <p className="text-gray-400 mb-1">{label}</p>
          <p className="text-primary font-bold">₹{payload[0].value}</p>
        </div>
      )
    }
    return null
  }

  const hoursEstimate = (stats.totalRides * 0.5 + 1).toFixed(1)

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold text-white mb-1">
          Welcome back, <span className="text-primary">{user?.name || 'Rider'}</span>
        </h1>
        <p className="text-gray-400 text-sm">Here's your performance today</p>
      </motion.div>

      <div className="grid grid-cols-2 gap-4">
        {[
          { label: 'Earnings Today', value: `₹${stats.totalEarnings}`, icon: DollarSign, color: 'text-primary', delay: 0 },
          { label: 'Rides', value: stats.totalRides, icon: Package, color: 'text-blue-400', delay: 0.1 },
          { label: 'Hours Est.', value: `${hoursEstimate}h`, icon: Clock, color: 'text-purple-400', delay: 0.2 },
          { label: 'Avg/km', value: `₹${stats.avgPerKm}`, icon: TrendingUp, color: 'text-yellow-400', delay: 0.3 }
        ].map((stat, idx) => (
          <motion.div key={idx} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: stat.delay }} className="glass-card-hover p-5">
            <div className="flex items-center justify-between mb-3">
              <stat.icon className={stat.color} size={22} />
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary/20 to-transparent" />
            </div>
            <div className={`text-3xl font-bold mb-1 ${stat.color}`}>{stat.value}</div>
            <div className="text-xs text-gray-400 uppercase tracking-wider">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }} className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-white">Weekly Earnings</h3>
          <button onClick={loadData}
            className="text-xs text-primary hover:text-primary-light transition-colors">Refresh</button>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={weeklyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="day" stroke="rgba(255,255,255,0.4)" style={{ fontSize: '11px' }} />
            <YAxis stroke="rgba(255,255,255,0.4)" style={{ fontSize: '11px' }} />
            <Tooltip content={<CustomTooltip />} />
            <Line type="monotone" dataKey="earnings" stroke="#00ff9f" strokeWidth={2.5}
              dot={{ fill: '#00ff9f', r: 4 }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
        <h3 className="text-lg font-bold text-white mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 gap-4">
          {quickActions.map((action, idx) => {
            const Icon = action.icon
            return (
              <motion.button key={idx} onClick={action.action}
                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.6 + idx * 0.1 }}
                whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                className={`glass-card-hover p-5 flex flex-col items-center gap-3 bg-gradient-to-br ${action.color} bg-opacity-5`}>
                <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${action.color} flex items-center justify-center`}>
                  <Icon className="text-white" size={22} />
                </div>
                <span className="text-sm font-semibold text-white">{action.label}</span>
              </motion.button>
            )
          })}
        </div>
      </motion.div>
    </div>
  )
}

export default HomePage
