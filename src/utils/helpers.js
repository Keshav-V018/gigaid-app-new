// Utility Functions

export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount)
}

export const formatTime = (timeString) => {
  const date = new Date(timeString)
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

export const formatDate = (dateString) => {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371 // Radius of the Earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
  return R * c // Distance in km
}

export const getTimeOfDay = () => {
  const hour = new Date().getHours()
  if (hour < 12) return 'morning'
  if (hour < 17) return 'afternoon'
  if (hour < 21) return 'evening'
  return 'night'
}

export const getFatigueRecommendation = (level, hours) => {
  const recommendations = {
    low: 'You\'re doing great! Stay hydrated.',
    medium: `You've worked ${hours} hours. Consider a 15-minute break.`,
    high: `Critical fatigue detected after ${hours} hours. Take a mandatory 30-minute rest.`
  }
  return recommendations[level] || recommendations.medium
}

export const calculateSafetyScore = (fatigueLevel, speedViolations, brakeScore) => {
  let score = 100
  
  // Fatigue penalty
  if (fatigueLevel === 'high') score -= 30
  else if (fatigueLevel === 'medium') score -= 15
  
  // Speed violations
  score -= speedViolations * 5
  
  // Brake score (0-100)
  score = (score + brakeScore) / 2
  
  return Math.max(0, Math.min(100, Math.round(score)))
}

export const vibrate = (pattern = [200]) => {
  if ('vibrate' in navigator) {
    navigator.vibrate(pattern)
  }
}

export const playSound = (type = 'alert') => {
  // Can be connected to actual sound files
  const soundMap = {
    alert: 'beep',
    success: 'ding',
    warning: 'buzz'
  }
  console.log(`Playing sound: ${soundMap[type]}`)
}
