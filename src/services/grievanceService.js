// Grievance Service
// Storage priority: Firebase Firestore (primary) → localStorage (fallback)
// Photo uploads: Firebase Storage (if available) → base64 localStorage
// Grievances collection: /grievances/{docId}

import { db } from '../firebase'

const GEMINI_KEY   = import.meta.env.VITE_GEMINI_API_KEY   || ''
const STORAGE_KEY  = 'gigaid_grievances'
const PHOTO_KEY    = 'gigaid_photos'

// ─── Firestore availability ───────────────────────────────────────────────────
const isFirestoreAvailable = () => {
  if (!db) return false
  try {
    return db._databaseId?.projectId !== 'gigaid-demo' &&
           !!db._databaseId?.projectId
  } catch { return false }
}

// ─── lazy-load Firestore module ───────────────────────────────────────────────
let _fs = null
const fs = async () => {
  if (!_fs) _fs = await import('firebase/firestore')
  return _fs
}

// ─── lazy-load Firebase Storage ──────────────────────────────────────────────
let _storage = null
let _storageApp = null
const getStorage = async () => {
  if (_storage) return _storage
  try {
    const { getStorage: gs } = await import('firebase/storage')
    const app = (await import('../firebase')).default
    _storage = gs(app)
    return _storage
  } catch { return null }
}

// ─── Platform meta ─────────────────────────────────────────────────────────────
export const PLATFORM_CONTACTS = {
  Swiggy:  { email: 'support@swiggy.in',    portal: 'https://support.swiggy.com',   grievanceOfficer: 'Nodal Officer, Swiggy (Bundl Technologies Pvt Ltd)' },
  Zomato:  { email: 'support@zomato.com',   portal: 'https://support.zomato.com',   grievanceOfficer: 'Nodal Officer, Zomato Limited' },
  Uber:    { email: 'support@uber.com',      portal: 'https://help.uber.com',        grievanceOfficer: 'Grievance Officer, Uber India Systems Pvt Ltd' },
  Ola:     { email: 'support@olacabs.com',   portal: 'https://support.olacabs.com',  grievanceOfficer: 'Nodal Officer, ANI Technologies Pvt Ltd' },
  Rapido:  { email: 'support@rapido.bike',   portal: 'https://support.rapido.bike',  grievanceOfficer: 'Grievance Officer, Roppen Transportation Services' },
  Dunzo:   { email: 'support@dunzo.in',      portal: 'https://support.dunzo.in',     grievanceOfficer: 'Nodal Officer, Dunzo Digital Pvt Ltd' },
  Blinkit: { email: 'support@blinkit.com',   portal: 'https://support.blinkit.com', grievanceOfficer: 'Nodal Officer, Blinkit (Grofers India Pvt Ltd)' },
  Zepto:   { email: 'support@zeptonow.com',  portal: 'https://support.zeptonow.com',grievanceOfficer: 'Nodal Officer, KiranaKart Technologies Pvt Ltd' },
}

export const ISSUE_TYPES = [
  'Payment Discrepancy', 'App Malfunction', 'Safety Incident',
  'Unfair Deactivation', 'Surge Not Applied', 'GPS/Route Error',
  'Customer Harassment', 'Incentive Not Credited',
  'Order Cancellation Issue', 'Other'
]

export const STATUS_FLOW = ['Submitted', 'Under Review', 'Escalated', 'Resolved', 'Rejected']

// ─── Photo upload ──────────────────────────────────────────────────────────────
// Tries Firebase Storage first, falls back to base64 in localStorage
export const uploadEvidencePhoto = async (userId, file) => {
  if (!file) return null

  // Try Firebase Storage
  const storage = await getStorage()
  if (storage && isFirestoreAvailable()) {
    try {
      const { ref, uploadBytes, getDownloadURL } = await import('firebase/storage')
      const path = `grievances/${userId}/${Date.now()}_${file.name}`
      const storageRef = ref(storage, path)
      const snap = await uploadBytes(storageRef, file)
      const url  = await getDownloadURL(snap.ref)
      return { url, path, source: 'firebase' }
    } catch (err) {
      console.warn('Firebase Storage upload failed, using base64:', err.message)
    }
  }

  // Fallback: store base64 in localStorage
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => {
      const base64 = reader.result
      const key    = `${PHOTO_KEY}_${userId}_${Date.now()}`
      try { localStorage.setItem(key, base64) } catch { /* quota exceeded — skip */ }
      resolve({ url: base64, path: key, source: 'local' })
    }
    reader.readAsDataURL(file)
  })
}

// ─── Save grievance ────────────────────────────────────────────────────────────
export const saveGrievance = async (userId, grievance) => {
  const record = {
    ...grievance,
    userId,
    id:        `GRV-${Date.now()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status:    'Submitted',
    timeline:  [{
      status:    'Submitted',
      note:      'Grievance submitted via GigAid',
      timestamp: new Date().toISOString()
    }]
  }

  // ── Firestore write ──
  if (isFirestoreAvailable()) {
    try {
      const { collection, addDoc, serverTimestamp } = await fs()
      const docRef = await addDoc(collection(db, 'grievances'), {
        ...record,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
      record.firestoreId = docRef.id
      console.log('Grievance saved to Firestore:', docRef.id)
    } catch (err) {
      console.warn('Firestore write failed, using localStorage only:', err.message)
    }
  }

  // ── Always write localStorage (offline safety net) ──
  const existing = getLocalGrievances(userId)
  localStorage.setItem(
    `${STORAGE_KEY}_${userId}`,
    JSON.stringify([record, ...existing])
  )

  return record
}

// ─── Get all grievances for user ───────────────────────────────────────────────
export const getGrievances = async (userId) => {
  // Try Firestore first
  if (isFirestoreAvailable()) {
    try {
      const { collection, query, where, orderBy, getDocs } = await fs()
      const q = query(
        collection(db, 'grievances'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      )
      const snap = await getDocs(q)
      const records = snap.docs.map(doc => ({
        ...doc.data(),
        firestoreId: doc.id,
        // Normalize server timestamp to ISO string for display
        createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || doc.data().createdAt
      }))
      // Sync back to localStorage
      localStorage.setItem(`${STORAGE_KEY}_${userId}`, JSON.stringify(records))
      return records
    } catch (err) {
      console.warn('Firestore read failed, using localStorage:', err.message)
    }
  }
  return getLocalGrievances(userId)
}

// ─── Real-time listener (Firestore) ───────────────────────────────────────────
// Returns unsubscribe fn. Falls back to null if Firestore unavailable.
export const subscribeToGrievances = async (userId, callback) => {
  if (!isFirestoreAvailable()) return null
  try {
    const { collection, query, where, orderBy, onSnapshot } = await fs()
    const q = query(
      collection(db, 'grievances'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    )
    return onSnapshot(q, (snap) => {
      const records = snap.docs.map(doc => ({
        ...doc.data(),
        firestoreId: doc.id,
        createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || doc.data().createdAt
      }))
      // Keep localStorage in sync
      localStorage.setItem(`${STORAGE_KEY}_${userId}`, JSON.stringify(records))
      callback(records)
    }, (err) => {
      console.warn('Realtime listener error:', err.message)
    })
  } catch (err) {
    console.warn('Failed to set up listener:', err.message)
    return null
  }
}

// ─── Update grievance status ───────────────────────────────────────────────────
export const updateGrievanceStatus = async (userId, grievanceId, newStatus, note = '') => {
  const timestamp = new Date().toISOString()
  const timelineEntry = { status: newStatus, note, timestamp }

  // Firestore update
  if (isFirestoreAvailable()) {
    try {
      const { doc, updateDoc, arrayUnion, serverTimestamp } = await fs()
      // find the firestoreId from localStorage
      const local = getLocalGrievances(userId)
      const target = local.find(g => g.id === grievanceId)
      if (target?.firestoreId) {
        await updateDoc(doc(db, 'grievances', target.firestoreId), {
          status:    newStatus,
          updatedAt: serverTimestamp(),
          timeline:  arrayUnion(timelineEntry)
        })
      }
    } catch (err) {
      console.warn('Firestore status update failed:', err.message)
    }
  }

  // localStorage update
  const existing = getLocalGrievances(userId)
  const updated  = existing.map(g =>
    g.id === grievanceId
      ? { ...g, status: newStatus, updatedAt: timestamp, timeline: [...(g.timeline || []), timelineEntry] }
      : g
  )
  localStorage.setItem(`${STORAGE_KEY}_${userId}`, JSON.stringify(updated))
  return updated
}

// ─── Delete grievance ──────────────────────────────────────────────────────────
export const deleteGrievance = async (userId, grievanceId) => {
  // Firestore delete
  if (isFirestoreAvailable()) {
    try {
      const { doc, deleteDoc } = await fs()
      const local  = getLocalGrievances(userId)
      const target = local.find(g => g.id === grievanceId)
      if (target?.firestoreId) {
        await deleteDoc(doc(db, 'grievances', target.firestoreId))
      }
    } catch (err) {
      console.warn('Firestore delete failed:', err.message)
    }
  }

  // localStorage delete
  const existing = getLocalGrievances(userId)
  const updated  = existing.filter(g => g.id !== grievanceId)
  localStorage.setItem(`${STORAGE_KEY}_${userId}`, JSON.stringify(updated))
  return updated
}

// ─── localStorage helpers ─────────────────────────────────────────────────────
export const getLocalGrievances = (userId) => {
  try {
    const data = localStorage.getItem(`${STORAGE_KEY}_${userId}`)
    return data ? JSON.parse(data) : []
  } catch { return [] }
}

// ─── Gemini: generate formal complaint ───────────────────────────────────────
export const generateComplaint = async ({ userInput, issueType, platform, user, orderId, amount, date }) => {
  const info  = PLATFORM_CONTACTS[platform] || {}
  const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })

  const systemPrompt = `You are a legal-grade complaint letter writer for Indian gig workers.
Generate a FORMAL complaint letter in the style of a government/consumer court submission.
Structure:
1. Sender block (top right): name, role, city, email
2. Date
3. Recipient block (To:)
4. SUBJECT line (ALL CAPS)
5. Salutation
6. Para 1: Identity and purpose
7. Para 2: Factual incident account with dates, amounts, IDs
8. Para 3: Rights under CCPA 2019 / Code on Social Security 2020
9. Para 4: Specific demands + 7-day deadline
10. "Yours faithfully," closing
11. Signature block with name, platform, city, date

Tone: Professional, firm, legally precise. Indian English. No emotional language. Max 400 words.
Return ONLY the letter text. No markdown, no backticks, no commentary.`

  const userPrompt = `Worker: ${user?.name || 'Gig Worker'} | Email: ${user?.email || 'worker@example.com'} | City: ${user?.city || 'Bengaluru, Karnataka'}
Platform: ${platform} | Issue: ${issueType}
Description: ${userInput}
Order/Trip ID: ${orderId || 'Not provided'} | Amount Disputed: ${amount ? '₹' + amount : 'Not specified'}
Incident Date: ${date || today} | Today: ${today}
Grievance Officer: ${info.grievanceOfficer || platform + ' Grievance Officer'}
Platform Email: ${info.email || ''}`

  if (GEMINI_KEY) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents: [{ parts: [{ text: userPrompt }] }]
          })
        }
      )
      if (res.ok) {
        const data = await res.json()
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text
        if (text) return { letter: text.trim(), source: 'gemini' }
      }
    } catch (err) { console.warn('Gemini failed:', err.message) }
  }

  return { letter: buildTemplateLetter({ userInput, issueType, platform, user, orderId, amount, date, info, today }), source: 'template' }
}

const buildTemplateLetter = ({ userInput, issueType, platform, user, orderId, amount, date, info, today }) => {
  const name = user?.name || 'Gig Worker'
  return `${name}
Delivery Partner, ${platform}
${user?.city || 'Bengaluru, Karnataka'}
Email: ${user?.email || ''}

Date: ${today}

To,
The Grievance Officer
${info.grievanceOfficer || platform}
${info.email || ''}

SUBJECT: FORMAL GRIEVANCE – ${issueType.toUpperCase()} – URGENT REDRESSAL REQUIRED

Respected Sir/Madam,

I, ${name}, registered delivery partner on the ${platform} platform, write to formally register a grievance regarding an issue that has directly impacted my livelihood.

${userInput}
${orderId ? `\nOrder/Trip Reference: ${orderId}` : ''}${amount ? `\nAmount in Dispute: ₹${amount}` : ''}
Date of Occurrence: ${date || today}

This constitutes a violation of the terms agreed at onboarding. Under the Consumer Protection Act, 2019 and the Code on Social Security, 2020, I am entitled to fair compensation and transparent dispute resolution.

I request the following within 7 working days:
1. Acknowledgement with a grievance reference number
2. Full investigation of the reported incident
3. Appropriate compensation or rectification
4. Written confirmation of corrective action taken

Failure to resolve this within the stipulated period will compel me to escalate to the National Consumer Disputes Redressal Commission (NCDRC) and the relevant Labour Commissioner.

Yours faithfully,

${name}
Registered Delivery Partner | ${platform} | ${user?.city || 'Bengaluru'}
Date: ${today}`
}

// ─── Gemini: voice transcription ──────────────────────────────────────────────
export const transcribeAudio = async (audioBlob) => {
  if (!GEMINI_KEY) return { text: '', simulated: true, error: 'No Gemini API key — please type your complaint.' }
  try {
    const reader = new FileReader()
    const b64 = await new Promise((res, rej) => {
      reader.onload = () => res(reader.result.split(',')[1])
      reader.onerror = rej
      reader.readAsDataURL(audioBlob)
    })
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: 'Transcribe this audio accurately. Return only the spoken text, nothing else.' },
              { inline_data: { mime_type: audioBlob.type || 'audio/webm', data: b64 } }
            ]
          }]
        })
      }
    )
    if (res.ok) {
      const data = await res.json()
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text
      if (text) return { text: text.trim(), simulated: false }
    }
  } catch (err) { console.warn('Transcription error:', err.message) }
  return { text: '', simulated: true, error: 'Transcription failed. Please type manually.' }
}

// ─── PDF download ─────────────────────────────────────────────────────────────
export const downloadLetterAsPDF = (letterText, refId = '') => {
  const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })
  const html  = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Grievance Letter ${refId}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,600;1,400&family=Source+Sans+3:wght@400;600&display=swap');
  *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
  body   { font-family: 'Source Sans 3', Georgia, serif; font-size: 13.5px; color: #1a1a1a; background: #fff; }
  .page  { max-width: 680px; margin: 0 auto; padding: 64px 72px; }
  .lh    { display: flex; align-items: flex-end; justify-content: space-between; padding-bottom: 18px; border-bottom: 2.5px solid #1a1a1a; margin-bottom: 32px; }
  .brand { font-family: 'EB Garamond', serif; font-size: 28px; font-weight: 600; letter-spacing: 4px; color: #1a1a1a; }
  .brand em { color: #009966; font-style: normal; }
  .meta  { font-size: 9px; color: #888; letter-spacing: 1.5px; text-transform: uppercase; text-align: right; line-height: 1.6; }
  pre    { white-space: pre-wrap; word-break: break-word; font-family: 'Source Sans 3', serif; font-size: 13px; line-height: 1.9; color: #222; }
  .footer{ margin-top: 56px; padding-top: 14px; border-top: 1px solid #ddd; display: flex; justify-content: space-between; font-size: 10px; color: #aaa; }
  @media print { @page { margin: 0; } .page { padding: 48px 60px; } }
</style>
</head>
<body>
<div class="page">
  <div class="lh">
    <div class="brand">GIG<em>AID</em></div>
    <div class="meta">Official Grievance Document<br>${refId ? 'Ref: ' + refId : ''}<br>${today}</div>
  </div>
  <pre>${letterText.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</pre>
  <div class="footer">
    <span>GigAid · Gig Worker Safety &amp; Rights Platform</span>
    <span>Generated: ${today}</span>
  </div>
</div>
</body>
</html>`

  const blob = new Blob([html], { type: 'text/html' })
  const url  = URL.createObjectURL(blob)
  const win  = window.open(url, '_blank')
  if (win) win.onload = () => { setTimeout(() => { win.print(); URL.revokeObjectURL(url) }, 600) }
}
