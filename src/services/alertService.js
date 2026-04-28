// Alert Service - manages alert state and generation
// Used by SafetyPage to generate dynamic alerts

export const createWeatherAlert = (weather) => ({
  id: `weather_${Date.now()}`,
  type: 'weather',
  title: `${weather.isStormy ? 'Thunderstorm' : 'Rain'} Alert – ${weather.city}`,
  description: `${weather.condition} detected with ${weather.windSpeed} wind speeds and visibility of ${weather.visibility}. Adjust your speed and increase caution.`,
  priority: weather.isStormy ? 'urgent' : 'high',
  actionLabel: 'UNDERSTOOD',
  actionLabel2: 'DISMISS'
})

export const createFatigueAlert = (hours) => ({
  id: `fatigue_${Date.now()}`,
  type: 'fatigue',
  title: hours > 10 ? 'Critical Fatigue Warning' : 'Fatigue Threshold Warning',
  description: hours > 10
    ? `You have been working for ${hours} hours without adequate rest. This is a safety-critical situation. Stop your deliveries and rest immediately.`
    : `${hours} hours on the road detected. System recommends a 15-minute break to maintain safe operating capacity.`,
  priority: hours > 10 ? 'urgent' : 'high',
  actionLabel: 'ACCEPT BREAK',
  actionLabel2: 'DISMISS'
})

export const shouldShowFatigueAlert = (hours) => hours > 6

export const getAlertPriorityScore = (priority) => {
  const scores = { urgent: 3, high: 2, medium: 1 }
  return scores[priority] || 0
}

export const sortAlertsByPriority = (alerts) =>
  [...alerts].sort((a, b) => getAlertPriorityScore(b.priority) - getAlertPriorityScore(a.priority))
