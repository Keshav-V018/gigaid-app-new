import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MapPin, Phone, AlertTriangle, CheckCircle } from 'lucide-react'

const HOLD_DURATION = 3000

const SOSButton = () => {
  const [isPressed, setIsPressed] = useState(false)
  const [holdProgress, setHoldProgress] = useState(0)
  const [phase, setPhase] = useState('idle') // idle | holding | sending | sent
  const [location, setLocation] = useState(null)
  const holdTimerRef = useRef(null)
  const progressRef = useRef(null)
  const startTimeRef = useRef(null)

  const cleanup = useCallback(() => {
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current)
    if (progressRef.current) clearInterval(progressRef.current)
  }, [])

  useEffect(() => {
    // Pre-fetch location silently
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => setLocation({ lat: pos.coords.latitude.toFixed(5), lng: pos.coords.longitude.toFixed(5) }),
        () => setLocation({ lat: '12.97194', lng: '77.59369' }) // Bengaluru fallback
      )
    } else {
      setLocation({ lat: '12.97194', lng: '77.59369' })
    }
    return cleanup
  }, [cleanup])

  const triggerSOS = useCallback(() => {
    cleanup()
    setPhase('sending')
    setHoldProgress(100)

    // Simulate sending alert (replace with real API call)
    console.log('🚨 SOS ACTIVATED', { location, timestamp: new Date().toISOString() })

    setTimeout(() => {
      setPhase('sent')
      setTimeout(() => {
        setPhase('idle')
        setHoldProgress(0)
        setIsPressed(false)
      }, 4000)
    }, 1500)
  }, [location, cleanup])

  const handlePressStart = useCallback((e) => {
    e.preventDefault()
    if (phase !== 'idle') return
    setIsPressed(true)
    setPhase('holding')
    startTimeRef.current = Date.now()

    progressRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current
      setHoldProgress(Math.min((elapsed / HOLD_DURATION) * 100, 100))
    }, 30)

    holdTimerRef.current = setTimeout(triggerSOS, HOLD_DURATION)
  }, [phase, triggerSOS])

  const handlePressEnd = useCallback(() => {
    if (phase === 'holding') {
      cleanup()
      setIsPressed(false)
      setPhase('idle')
      setHoldProgress(0)
    }
  }, [phase, cleanup])

  const circumference = 2 * Math.PI * 54 // r=54
  const strokeDashoffset = circumference - (holdProgress / 100) * circumference

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
      <div className="glass-card overflow-hidden">
        {/* Top bar progress */}
        <div className="h-1.5 bg-danger/20 relative overflow-hidden">
          <motion.div className="h-full bg-danger"
            animate={{ width: `${holdProgress}%` }}
            transition={{ duration: 0.05 }} />
        </div>

        <div className="p-6">
          {/* Title row */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-white">Emergency SOS</h3>
              <p className="text-xs text-gray-500 mt-0.5">Hold button to send alert with location</p>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-danger/10 border border-danger/20">
              <div className="w-1.5 h-1.5 rounded-full bg-danger animate-pulse" />
              <span className="text-xs text-danger font-semibold">LIVE</span>
            </div>
          </div>

          {/* Main SOS Button */}
          <div className="flex flex-col items-center">
            <div className="relative mb-5"
              onMouseDown={handlePressStart}
              onMouseUp={handlePressEnd}
              onMouseLeave={handlePressEnd}
              onTouchStart={handlePressStart}
              onTouchEnd={handlePressEnd}
              style={{ cursor: phase === 'sent' ? 'default' : 'pointer', userSelect: 'none', WebkitUserSelect: 'none' }}>

              {/* Pulse rings on sent */}
              {phase === 'sent' && [1, 2, 3].map(i => (
                <motion.div key={i}
                  className="absolute inset-0 rounded-full border-2 border-danger"
                  initial={{ scale: 1, opacity: 0.8 }}
                  animate={{ scale: 2 + i * 0.5, opacity: 0 }}
                  transition={{ duration: 2, delay: i * 0.3, repeat: Infinity }}
                />
              ))}

              {/* SVG ring progress */}
              <svg width="128" height="128" className="absolute inset-0 -rotate-90" style={{ top: -4, left: -4 }}>
                <circle cx="64" cy="64" r="54" fill="none" stroke="rgba(255,71,87,0.15)" strokeWidth="5" />
                <motion.circle cx="64" cy="64" r="54" fill="none" stroke="#ff4757" strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  animate={{ strokeDashoffset }}
                  transition={{ duration: 0.05 }} />
              </svg>

              {/* Button circle */}
              <motion.div
                className={`w-28 h-28 rounded-full flex flex-col items-center justify-center relative z-10
                  ${phase === 'sent' ? 'bg-gradient-to-br from-green-500 to-green-700'
                    : phase === 'sending' ? 'bg-gradient-to-br from-orange-500 to-danger'
                    : 'bg-gradient-to-br from-danger to-danger-dark'}
                  shadow-[0_0_40px_rgba(255,71,87,0.4)]`}
                animate={isPressed && phase === 'holding' ? { scale: [1, 0.95, 1] } : { scale: 1 }}
                transition={{ duration: 0.4, repeat: isPressed ? Infinity : 0 }}
                whileTap={{ scale: 0.93 }}>

                <AnimatePresence mode="wait">
                  {phase === 'sent' ? (
                    <motion.div key="sent" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                      className="flex flex-col items-center">
                      <CheckCircle size={32} className="text-white mb-1" />
                      <span className="text-white text-xs font-bold">SENT!</span>
                    </motion.div>
                  ) : phase === 'sending' ? (
                    <motion.div key="sending" className="flex flex-col items-center"
                      animate={{ opacity: [1, 0.5, 1] }} transition={{ duration: 0.8, repeat: Infinity }}>
                      <Phone size={28} className="text-white mb-1" />
                      <span className="text-white text-xs font-bold">SENDING</span>
                    </motion.div>
                  ) : (
                    <motion.div key="idle" className="flex flex-col items-center">
                      <AlertTriangle size={30} className="text-white mb-1" />
                      <span className="text-white text-sm font-black tracking-widest">SOS</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </div>

            {/* Status text */}
            <AnimatePresence mode="wait">
              <motion.div key={phase} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }} className="text-center">
                {phase === 'idle' && (
                  <p className="text-gray-400 text-sm">Press and hold for 3 seconds to activate</p>
                )}
                {phase === 'holding' && (
                  <div>
                    <p className="text-danger font-bold text-base">
                      Hold... {((HOLD_DURATION - (holdProgress * HOLD_DURATION / 100)) / 1000).toFixed(1)}s
                    </p>
                    <p className="text-gray-500 text-xs mt-1">Release to cancel</p>
                  </div>
                )}
                {phase === 'sending' && (
                  <p className="text-warning font-bold text-sm">Sending emergency alert...</p>
                )}
                {phase === 'sent' && (
                  <div>
                    <p className="text-green-400 font-bold text-base">Emergency Alert Sent!</p>
                    <p className="text-gray-400 text-xs mt-1">Contacts and base notified</p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Location row */}
          <div className="mt-5 flex items-center justify-center gap-2 p-3 rounded-xl bg-white/5">
            <MapPin size={14} className="text-primary flex-shrink-0" />
            <span className="text-xs text-gray-400 font-mono">
              {location ? `${location.lat}, ${location.lng}` : 'Acquiring location...'}
            </span>
            {phase === 'sent' && (
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="text-xs text-green-400 font-semibold">✓ Shared</motion.span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default SOSButton
