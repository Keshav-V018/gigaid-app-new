import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext(null)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const saved = localStorage.getItem('gigaid_user')
    if (saved) {
      try { setUser(JSON.parse(saved)) } catch { /* ignore */ }
    }
    setLoading(false)
  }, [])

  const login = (email, _password) => {
    const name = email.split('@')[0]
    const mockUser = {
      id: `user_${Date.now()}`,
      name: name.charAt(0).toUpperCase() + name.slice(1),
      email,
      phone: '+91 98765 43210',
      city: 'Bengaluru',
      platform: 'Swiggy',
      joinedDate: new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
      totalOrders: Math.floor(Math.random() * 500) + 50,
      totalEarnings: Math.floor(Math.random() * 30000) + 10000
    }
    localStorage.setItem('gigaid_user', JSON.stringify(mockUser))
    setUser(mockUser)
    return Promise.resolve(mockUser)
  }

  const signup = (email, _password, name, city, platform) => {
    const newUser = {
      id: `user_${Date.now()}`,
      name: name || email.split('@')[0],
      email,
      phone: '',
      city: city || 'Bengaluru',
      platform: platform || 'Swiggy',
      joinedDate: new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
      totalOrders: 0,
      totalEarnings: 0
    }
    localStorage.setItem('gigaid_user', JSON.stringify(newUser))
    setUser(newUser)
    return Promise.resolve(newUser)
  }

  const logout = () => {
    localStorage.removeItem('gigaid_user')
    setUser(null)
    return Promise.resolve()
  }

  const updateProfile = (updates) => {
    const updated = { ...user, ...updates }
    localStorage.setItem('gigaid_user', JSON.stringify(updated))
    setUser(updated)
    return Promise.resolve(updated)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, updateProfile, isAuthenticated: !!user }}>
      {!loading && children}
    </AuthContext.Provider>
  )
}
