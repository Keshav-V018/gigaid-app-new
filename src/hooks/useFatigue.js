import { useState, useEffect } from 'react'

export const useFatigue = () => {
  const [fatigueLevel, setFatigueLevel] = useState('low')
  const [hoursWorked, setHoursWorked] = useState(0)
  
  useEffect(() => {
    // Simulate real-time fatigue tracking
    const interval = setInterval(() => {
      setHoursWorked(prev => {
        const newHours = prev + 0.1
        
        // Update fatigue based on hours
        if (newHours < 4) {
          setFatigueLevel('low')
        } else if (newHours < 8) {
          setFatigueLevel('medium')
        } else {
          setFatigueLevel('high')
        }
        
        return newHours
      })
    }, 60000) // Update every minute (simulated as hours)
    
    return () => clearInterval(interval)
  }, [])
  
  const resetFatigue = () => {
    setHoursWorked(0)
    setFatigueLevel('low')
  }
  
  return {
    fatigueLevel,
    hoursWorked: hoursWorked.toFixed(1),
    resetFatigue
  }
}
