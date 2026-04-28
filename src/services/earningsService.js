// Earnings Service - Firebase Firestore with localStorage fallback
import { db } from '../firebase'

const STORAGE_KEY = 'gigaid_rides'

// Check if Firestore is available and configured
const isFirestoreAvailable = () => {
  if (!db) return false
  // Check if we have a real project ID (not demo)
  try {
    return db._databaseId?.projectId !== 'gigaid-demo' &&
           db._databaseId?.projectId !== undefined
  } catch {
    return false
  }
}

// ---- localStorage helpers (always-available fallback) ----
const getLocalRides = (userId) => {
  try {
    const data = localStorage.getItem(`${STORAGE_KEY}_${userId}`)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

const saveLocalRides = (userId, rides) => {
  localStorage.setItem(`${STORAGE_KEY}_${userId}`, JSON.stringify(rides))
}

// ---- Firebase helpers ----
let firestoreModule = null
const getFirestoreModule = async () => {
  if (!firestoreModule) {
    firestoreModule = await import('firebase/firestore')
  }
  return firestoreModule
}

// ---- Public API ----

export const addRide = async (userId, rideData) => {
  const ride = {
    ...rideData,
    id: Date.now().toString(),
    createdAt: new Date().toISOString(),
    userId,
    payPerKm: rideData.distance > 0
      ? parseFloat((rideData.payout / rideData.distance).toFixed(2))
      : 0,
    flagged: (rideData.payout / rideData.distance) < 8
  }

  // Try Firestore first
  if (isFirestoreAvailable()) {
    try {
      const { collection, addDoc, serverTimestamp } = await getFirestoreModule()
      const docRef = await addDoc(collection(db, 'rides'), {
        ...ride,
        createdAt: serverTimestamp()
      })
      ride.firestoreId = docRef.id
    } catch (err) {
      console.warn('Firestore write failed, using localStorage:', err.message)
    }
  }

  // Always save to localStorage too
  const existing = getLocalRides(userId)
  const updated = [ride, ...existing]
  saveLocalRides(userId, updated)
  return ride
}

export const getRides = async (userId) => {
  // Try Firestore first
  if (isFirestoreAvailable()) {
    try {
      const { collection, query, where, orderBy, getDocs } = await getFirestoreModule()
      const q = query(
        collection(db, 'rides'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      )
      const snapshot = await getDocs(q)
      const rides = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }))
      // Sync to localStorage
      saveLocalRides(userId, rides)
      return rides
    } catch (err) {
      console.warn('Firestore read failed, using localStorage:', err.message)
    }
  }

  return getLocalRides(userId)
}

export const deleteRide = async (userId, rideId) => {
  // localStorage delete
  const existing = getLocalRides(userId)
  const updated = existing.filter(r => r.id !== rideId)
  saveLocalRides(userId, updated)

  // Firestore delete
  if (isFirestoreAvailable()) {
    try {
      const { doc, deleteDoc } = await getFirestoreModule()
      const ride = existing.find(r => r.id === rideId)
      if (ride?.firestoreId) {
        await deleteDoc(doc(db, 'rides', ride.firestoreId))
      }
    } catch (err) {
      console.warn('Firestore delete failed:', err.message)
    }
  }

  return updated
}

export const computeStats = (rides) => {
  if (!rides || rides.length === 0) {
    return { totalEarnings: 0, totalDistance: 0, avgPerKm: 0, totalRides: 0 }
  }
  const totalEarnings = rides.reduce((s, r) => s + (r.payout || 0), 0)
  const totalDistance = rides.reduce((s, r) => s + (r.distance || 0), 0)
  const avgPerKm = totalDistance > 0
    ? parseFloat((totalEarnings / totalDistance).toFixed(2))
    : 0
  return { totalEarnings, totalDistance: parseFloat(totalDistance.toFixed(1)), avgPerKm, totalRides: rides.length }
}

// Build last-7-days chart data from rides array
export const buildWeeklyChartData = (rides) => {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const now = new Date()
  const result = []

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(now.getDate() - i)
    const label = days[d.getDay()]
    const dateStr = d.toDateString()

    const dayEarnings = rides
      .filter(r => new Date(r.createdAt).toDateString() === dateStr)
      .reduce((s, r) => s + (r.payout || 0), 0)

    result.push({ day: label, earnings: dayEarnings })
  }
  return result
}
