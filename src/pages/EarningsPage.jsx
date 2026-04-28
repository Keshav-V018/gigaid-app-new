import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, TrendingUp, AlertCircle, Trash2, RefreshCw, X } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Bar, BarChart } from 'recharts'
import { addRide, getRides, deleteRide, computeStats, buildWeeklyChartData } from '../services/earningsService'
import { useAuth } from '../context/AuthContext'

const PLATFORMS = ['Swiggy', 'Zomato', 'Dunzo', 'Zepto', 'Blinkit', 'Rapido', 'Uber Eats']

const EarningsPage = () => {
  const { user } = useAuth()
  const [rides, setRides] = useState([])
  const [stats, setStats] = useState({ totalEarnings: 0, totalDistance: 0, avgPerKm: 0, totalRides: 0 })
  const [weeklyData, setWeeklyData] = useState([])
  const [showAddForm, setShowAddForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [newRide, setNewRide] = useState({ distance: '', payout: '', time: '', platform: 'Swiggy' })
  const [activeChart, setActiveChart] = useState('line')

  const loadRides = useCallback(async () => {
    if (!user?.id) return
    setLoading(true)
    try {
      const data = await getRides(user.id)
      setRides(data)
      setStats(computeStats(data))
      setWeeklyData(buildWeeklyChartData(data))
    } catch (err) {
      console.error('Failed to load rides:', err)
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => { loadRides() }, [loadRides])

  const handleAddRide = async () => {
    if (!newRide.distance || !newRide.payout || !newRide.time) return
    setAdding(true)
    try {
      const now = new Date()
      const [h, m] = newRide.time.split(':')
      now.setHours(parseInt(h), parseInt(m))
      const ride = await addRide(user.id, {
        distance: parseFloat(newRide.distance),
        payout: parseFloat(newRide.payout),
        time: new Date(now).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        platform: newRide.platform
      })
      const updated = [ride, ...rides]
      setRides(updated)
      setStats(computeStats(updated))
      setWeeklyData(buildWeeklyChartData(updated))
      setNewRide({ distance: '', payout: '', time: '', platform: 'Swiggy' })
      setShowAddForm(false)
    } catch (err) {
      console.error('Failed to add ride:', err)
    } finally {
      setAdding(false)
    }
  }

  const handleDelete = async (rideId) => {
    try {
      const updated = await deleteRide(user.id, rideId)
      setRides(updated)
      setStats(computeStats(updated))
      setWeeklyData(buildWeeklyChartData(updated))
    } catch (err) {
      console.error('Delete failed:', err)
    }
  }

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

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Earnings Tracker</h1>
          <p className="text-gray-400 text-sm">Real-time payout monitoring</p>
        </div>
        <div className="flex gap-2">
          <button onClick={loadRides} className="p-2 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-primary transition-colors">
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
          <button onClick={() => setShowAddForm(!showAddForm)} className="btn-primary flex items-center gap-2 text-sm px-4 py-2">
            <Plus size={18} />
            <span>Add Ride</span>
          </button>
        </div>
      </motion.div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total Earnings', value: `₹${stats.totalEarnings}`, color: 'text-primary', sub: `${stats.totalRides} rides` },
          { label: 'Distance', value: `${stats.totalDistance}km`, color: 'text-blue-400', sub: 'total today' },
          { label: 'Avg/km', value: `₹${stats.avgPerKm}`, color: 'text-yellow-400', sub: stats.avgPerKm < 8 ? '⚠️ low' : '✅ good' }
        ].map((stat, idx) => (
          <motion.div key={idx} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.1 }} className="glass-card p-4">
            <div className={`text-xl font-bold mb-1 ${stat.color}`}>{stat.value}</div>
            <div className="text-xs text-gray-400 uppercase">{stat.label}</div>
            <div className="text-xs text-gray-500 mt-1">{stat.sub}</div>
          </motion.div>
        ))}
      </div>

      {/* Weekly Chart */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
        className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-white">7-Day Earnings</h3>
          <div className="flex gap-2">
            {['line', 'bar'].map(type => (
              <button key={type} onClick={() => setActiveChart(type)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${activeChart === type ? 'bg-primary text-dark' : 'bg-white/5 text-gray-400 hover:text-white'}`}>
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          {activeChart === 'line' ? (
            <LineChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="day" stroke="rgba(255,255,255,0.4)" style={{ fontSize: '11px' }} />
              <YAxis stroke="rgba(255,255,255,0.4)" style={{ fontSize: '11px' }} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="earnings" stroke="#00ff9f" strokeWidth={2.5}
                dot={{ fill: '#00ff9f', r: 4 }} activeDot={{ r: 6 }} />
            </LineChart>
          ) : (
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="day" stroke="rgba(255,255,255,0.4)" style={{ fontSize: '11px' }} />
              <YAxis stroke="rgba(255,255,255,0.4)" style={{ fontSize: '11px' }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="earnings" fill="#00ff9f" fillOpacity={0.8} radius={[4, 4, 0, 0]} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </motion.div>

      {/* Add Ride Form */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }} className="glass-card p-5 overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">New Ride</h3>
              <button onClick={() => setShowAddForm(false)} className="text-gray-500 hover:text-white transition-colors">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="text-xs text-gray-400 mb-1 block uppercase tracking-wider">Distance (km)</label>
                <input type="number" placeholder="e.g. 5.2" value={newRide.distance}
                  onChange={e => setNewRide({ ...newRide, distance: e.target.value })}
                  className="w-full bg-dark-card border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30 transition-all" />
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block uppercase tracking-wider">Payout (₹)</label>
                <input type="number" placeholder="e.g. 45" value={newRide.payout}
                  onChange={e => setNewRide({ ...newRide, payout: e.target.value })}
                  className="w-full bg-dark-card border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30 transition-all" />
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block uppercase tracking-wider">Time</label>
                <input type="time" value={newRide.time}
                  onChange={e => setNewRide({ ...newRide, time: e.target.value })}
                  className="w-full bg-dark-card border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30 transition-all" />
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block uppercase tracking-wider">Platform</label>
                <select value={newRide.platform}
                  onChange={e => setNewRide({ ...newRide, platform: e.target.value })}
                  className="w-full bg-dark-card border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30 transition-all">
                  {PLATFORMS.map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
            </div>
            {newRide.distance && newRide.payout && (
              <div className={`text-xs px-3 py-2 rounded-lg mb-3 ${(newRide.payout / newRide.distance) < 8 ? 'bg-danger/10 text-danger' : 'bg-primary/10 text-primary'}`}>
                {(newRide.payout / newRide.distance) < 8
                  ? `⚠️ Below avg: ₹${(newRide.payout / newRide.distance).toFixed(2)}/km — Consider flagging this ride`
                  : `✅ Good rate: ₹${(newRide.payout / newRide.distance).toFixed(2)}/km`}
              </div>
            )}
            <button onClick={handleAddRide} disabled={adding || !newRide.distance || !newRide.payout || !newRide.time}
              className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
              {adding ? <RefreshCw size={16} className="animate-spin" /> : <Plus size={16} />}
              <span>{adding ? 'Saving...' : 'Add Ride'}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rides List */}
      <div>
        <h3 className="text-lg font-bold text-white mb-3">
          Recent Rides
          {loading && <span className="ml-2 text-xs text-gray-500 font-normal">Loading...</span>}
        </h3>
        <div className="space-y-3">
          <AnimatePresence>
            {rides.length === 0 && !loading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="glass-card p-10 text-center">
                <div className="text-4xl mb-3">🏍️</div>
                <p className="text-gray-400">No rides yet. Add your first ride above!</p>
              </motion.div>
            )}
            {rides.map((ride, idx) => (
              <motion.div key={ride.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }} transition={{ delay: Math.min(idx * 0.04, 0.3) }}
                className={`glass-card p-4 ${ride.flagged ? 'border-l-4 border-l-danger' : 'border-l-4 border-l-transparent'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center text-lg">
                      🏍️
                    </div>
                    <div>
                      <div className="text-white font-semibold">{ride.platform}</div>
                      <div className="text-xs text-gray-500">{ride.time} · {ride.distance} km · ₹{ride.payPerKm || (ride.payout / ride.distance).toFixed(1)}/km</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-lg font-bold text-primary">₹{ride.payout}</div>
                    </div>
                    <button onClick={() => handleDelete(ride.id)}
                      className="p-1.5 rounded-lg text-gray-600 hover:text-danger hover:bg-danger/10 transition-all">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                {ride.flagged && (
                  <div className="flex items-center gap-2 mt-2 p-2 rounded-lg bg-danger/10">
                    <AlertCircle size={14} className="text-danger flex-shrink-0" />
                    <span className="text-xs text-danger">Below average pay — ₹{ride.payPerKm || (ride.payout / ride.distance).toFixed(2)}/km (min ₹8/km expected)</span>
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

export default EarningsPage
