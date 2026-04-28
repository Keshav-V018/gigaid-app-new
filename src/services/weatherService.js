// Weather Service - OpenWeatherMap API with mock fallback
const API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY || ''
const BASE_URL = 'https://api.openweathermap.org/data/2.5'

const WEATHER_ICONS = {
  Clear: '☀️',
  Clouds: '⛅',
  Rain: '🌧️',
  Drizzle: '🌦️',
  Thunderstorm: '⛈️',
  Snow: '❄️',
  Mist: '🌫️',
  Haze: '🌫️',
  Fog: '🌫️',
  Smoke: '💨',
  Dust: '💨',
  Sand: '💨',
  Tornado: '🌪️'
}

const MOCK_DATA = {
  city: 'Bengaluru, IN',
  temperature: 26,
  feelsLike: 28,
  condition: 'Partly Cloudy',
  description: 'few clouds',
  windSpeed: '14 km/h',
  visibility: '6.2 km',
  humidity: 72,
  icon: '⛅',
  main: 'Clouds',
  isRaining: false,
  isStormy: false
}

export const fetchWeather = async (city = 'Bengaluru') => {
  if (!API_KEY || API_KEY === '') {
    return {
      ...MOCK_DATA,
      temperature: 24 + Math.floor(Math.random() * 6),
      humidity: 65 + Math.floor(Math.random() * 20),
      windSpeed: `${10 + Math.floor(Math.random() * 15)} km/h`
    }
  }

  try {
    const res = await fetch(
      `${BASE_URL}/weather?q=${encodeURIComponent(city)},IN&appid=${API_KEY}&units=metric`
    )
    if (!res.ok) throw new Error(`API error: ${res.status}`)
    const data = await res.json()
    const main = data.weather[0]?.main || 'Clear'
    return {
      city: `${data.name}, ${data.sys.country}`,
      temperature: Math.round(data.main.temp),
      feelsLike: Math.round(data.main.feels_like),
      condition: data.weather[0]?.main || 'Clear',
      description: data.weather[0]?.description || '',
      windSpeed: `${Math.round(data.wind.speed * 3.6)} km/h`,
      visibility: `${((data.visibility || 10000) / 1000).toFixed(1)} km`,
      humidity: data.main.humidity,
      icon: WEATHER_ICONS[main] || '🌤️',
      main,
      isRaining: ['Rain', 'Drizzle', 'Thunderstorm'].includes(main),
      isStormy: main === 'Thunderstorm'
    }
  } catch (err) {
    console.warn('Weather API failed, using mock:', err.message)
    return MOCK_DATA
  }
}

export const generateSafetyAdvice = async (hoursWorked, weather) => {
  const GEMINI_KEY = import.meta.env.VITE_GEMINI_API_KEY || ''
  const context = {
    hoursWorked,
    isRaining: weather?.isRaining || false,
    isStormy: weather?.isStormy || false,
    windSpeed: weather?.windSpeed || '0 km/h',
    visibility: weather?.visibility || '10 km',
    temperature: weather?.temperature || 25,
    condition: weather?.condition || 'Clear'
  }

  if (GEMINI_KEY) {
    try {
      const prompt = `You are a safety advisor for gig delivery workers in India. Based on: ${hoursWorked} hours worked today, weather: ${context.condition}, wind: ${context.windSpeed}, visibility: ${context.visibility}, temp: ${context.temperature}°C. Provide a 2-sentence safety recommendation. Be direct and practical. Start with risk level: Low/Medium/High/Critical.`
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${GEMINI_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        }
      )
      if (res.ok) {
        const data = await res.json()
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text
        if (text) return { advice: text, source: 'gemini' }
      }
    } catch (err) {
      console.warn('Gemini failed:', err.message)
    }
  }

  return { advice: getRuleBasedAdvice(context), source: 'rules' }
}

const getRuleBasedAdvice = ({ hoursWorked, isRaining, isStormy, windSpeed, visibility }) => {
  const windNum = parseInt(windSpeed) || 0
  const visNum = parseFloat(visibility) || 10
  if (isStormy || hoursWorked > 10) {
    return isStormy
      ? `🔴 Critical Risk: Thunderstorm detected — pull over immediately and wait for the storm to pass. Do not ride in these conditions.`
      : `🔴 Critical Risk: You've worked ${hoursWorked}h — severe fatigue zone. Stop and rest for at least 30 minutes before your next delivery.`
  }
  if (isRaining && hoursWorked > 7) {
    return `🟠 High Risk: Rain combined with ${hoursWorked}h of work significantly increases accident probability. Reduce speed by 30%, extend following distance, and take a 15-min break now.`
  }
  if (isRaining || windNum > 30) {
    return isRaining
      ? `🟡 Medium Risk: Wet roads detected — maintain lower speeds, avoid sudden braking, and keep both hands on handlebars at all times.`
      : `🟡 Medium Risk: Strong winds (${windSpeed}) may affect vehicle stability. Slow down and avoid overtaking on open stretches.`
  }
  if (hoursWorked > 8) {
    return `🟡 Medium Risk: ${hoursWorked}h on the road today. Fatigue is quietly impairing your reaction time. Take a 20-min break, drink water, and stretch before continuing.`
  }
  if (visNum < 3) {
    return `🟡 Medium Risk: Low visibility (${visibility}). Use headlights, reduce speed significantly, and avoid overtaking until conditions improve.`
  }
  if (hoursWorked > 5) {
    return `🟢 Low-Medium Risk: ${hoursWorked}h worked — stay alert for early fatigue. Hydrate, keep your phone mounted, and plan for a short rest in the next hour.`
  }
  return `🟢 Low Risk: Conditions are good and your work hours are manageable. Maintain safe speed and stay visible to other road users.`
}
