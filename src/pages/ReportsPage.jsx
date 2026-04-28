import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Mic, MicOff, FileText, Upload, Send, Download, Edit3, CheckCircle,
  X, Search, ChevronRight, Clock, Zap, AlertCircle, RefreshCw,
  Sparkles, Eye, Trash2, Plus, Wifi, WifiOff, Circle
} from 'lucide-react'
import {
  generateComplaint, downloadLetterAsPDF,
  saveGrievance, getGrievances, deleteGrievance,
  updateGrievanceStatus, subscribeToGrievances,
  uploadEvidencePhoto, getLocalGrievances,
  PLATFORM_CONTACTS, ISSUE_TYPES, STATUS_FLOW, transcribeAudio
} from '../services/grievanceService'
import { useAuth } from '../context/AuthContext'

// ── Status config ─────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  'Submitted':     { color: 'text-yellow-400', bg: 'bg-yellow-400/10',  border: 'border-yellow-400/30', dot: 'bg-yellow-400' },
  'Under Review':  { color: 'text-blue-400',   bg: 'bg-blue-400/10',    border: 'border-blue-400/30',   dot: 'bg-blue-400'   },
  'Escalated':     { color: 'text-orange-400', bg: 'bg-orange-400/10',  border: 'border-orange-400/30', dot: 'bg-orange-400' },
  'Resolved':      { color: 'text-primary',    bg: 'bg-primary/10',     border: 'border-primary/30',    dot: 'bg-primary'    },
  'Rejected':      { color: 'text-danger',     bg: 'bg-danger/10',      border: 'border-danger/30',     dot: 'bg-danger'     }
}

const PLATFORMS = Object.keys(PLATFORM_CONTACTS)

// ── Voice Recorder ────────────────────────────────────────────────────────────
const VoiceRecorder = ({ onTranscript, onRecording }) => {
  const [isRecording, setIsRecording] = useState(false)
  const [secs, setSecs]               = useState(0)
  const [processing, setProcessing]   = useState(false)
  const [error, setError]             = useState('')
  const mediaRef  = useRef(null)
  const chunksRef = useRef([])
  const timerRef  = useRef(null)

  const start = async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      chunksRef.current = []
      const rec = new MediaRecorder(stream)
      mediaRef.current = rec
      rec.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      rec.onstop = async () => {
        stream.getTracks().forEach(t => t.stop())
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        setProcessing(true)
        const result = await transcribeAudio(blob)
        setProcessing(false)
        if (result.error) setError(result.error)
        if (result.text) onTranscript(result.text)
      }
      rec.start()
      setIsRecording(true)
      onRecording(true)
      setSecs(0)
      timerRef.current = setInterval(() => setSecs(s => s + 1), 1000)
    } catch { setError('Microphone access denied. Please allow microphone in browser settings.') }
  }

  const stop = () => {
    if (mediaRef.current?.state === 'recording') mediaRef.current.stop()
    clearInterval(timerRef.current)
    setIsRecording(false)
    onRecording(false)
    setSecs(0)
  }

  useEffect(() => () => clearInterval(timerRef.current), [])
  const fmt = s => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`

  return (
    <div className="flex flex-col items-center py-4 gap-3">
      <motion.button
        onClick={isRecording ? stop : start}
        whileTap={{ scale: 0.92 }}
        className={`relative w-[72px] h-[72px] rounded-full flex items-center justify-center transition-all duration-300
          ${processing ? 'bg-yellow-500/20 border-2 border-yellow-500'
            : isRecording ? 'bg-danger/20 border-2 border-danger shadow-danger-glow'
            : 'bg-primary/20 border-2 border-primary shadow-glow'}`}>
        {isRecording && [1,2].map(i => (
          <motion.div key={i} className="absolute inset-0 rounded-full border border-danger"
            animate={{ scale: 1 + i*0.45, opacity: 0 }}
            transition={{ duration: 1.4, delay: i*0.35, repeat: Infinity }} />
        ))}
        {processing
          ? <RefreshCw size={26} className="text-yellow-400 animate-spin" />
          : isRecording
          ? <MicOff size={26} className="text-danger" />
          : <Mic size={26} className="text-primary" />}
      </motion.button>
      <p className="text-sm font-semibold">
        {processing ? <span className="text-yellow-400">Transcribing with Gemini…</span>
          : isRecording ? <span className="text-danger">{fmt(secs)} · Tap to stop</span>
          : <span className="text-gray-400">Tap to start recording</span>}
      </p>
      {error && <p className="text-xs text-danger text-center px-4">{error}</p>}
    </div>
  )
}

// ── Timeline Component ────────────────────────────────────────────────────────
const GrievanceTimeline = ({ timeline = [] }) => (
  <div className="space-y-3 py-2">
    {timeline.map((entry, i) => {
      const sc = STATUS_CONFIG[entry.status] || STATUS_CONFIG['Submitted']
      return (
        <div key={i} className="flex gap-3">
          <div className="flex flex-col items-center">
            <div className={`w-3 h-3 rounded-full flex-shrink-0 mt-0.5 ${sc.dot}`} />
            {i < timeline.length - 1 && <div className="w-0.5 flex-1 bg-white/10 mt-1" />}
          </div>
          <div className="pb-3">
            <div className={`text-xs font-bold ${sc.color}`}>{entry.status}</div>
            {entry.note && <div className="text-xs text-gray-400 mt-0.5">{entry.note}</div>}
            <div className="text-[10px] text-gray-600 mt-1">
              {entry.timestamp ? new Date(entry.timestamp).toLocaleString('en-IN') : ''}
            </div>
          </div>
        </div>
      )
    })}
  </div>
)

// ── Letter Preview Modal ──────────────────────────────────────────────────────
const LetterPreviewModal = ({ letter, platform, refId, onClose, onApprove, isHistory = false }) => {
  const [editedLetter, setEditedLetter] = useState(letter)
  const [editMode,     setEditMode]     = useState(false)
  const contact = PLATFORM_CONTACTS[platform] || {}

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}>
      <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 350 }}
        className="w-full sm:max-w-2xl max-h-[92vh] flex flex-col glass-card rounded-b-none sm:rounded-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center">
              <FileText size={18} className="text-primary" />
            </div>
            <div>
              <h3 className="text-white font-bold">
                {isHistory ? 'Grievance Letter' : 'AI Draft — Review Before Submitting'}
              </h3>
              {refId && <p className="text-xs text-gray-500 font-mono">{refId}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setEditMode(e => !e)}
              className={`p-2 rounded-lg transition-colors ${editMode ? 'bg-primary/20 text-primary' : 'bg-white/5 text-gray-400 hover:text-white'}`}>
              <Edit3 size={15} />
            </button>
            <button onClick={onClose} className="p-2 rounded-lg bg-white/5 text-gray-400 hover:text-white">
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Platform banner */}
        <div className="px-5 pt-4 flex-shrink-0">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-primary/5 border border-primary/20">
            <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center font-bold text-primary">
              {platform?.[0] || '?'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs text-gray-500">Addressed to</div>
              <div className="text-white text-sm font-semibold truncate">{contact.grievanceOfficer || platform}</div>
              <div className="text-xs text-primary truncate">{contact.email}</div>
            </div>
            <a href={contact.portal} target="_blank" rel="noopener noreferrer"
              className="text-xs text-gray-500 hover:text-primary transition-colors underline flex-shrink-0">
              Portal →
            </a>
          </div>
        </div>

        {/* Letter body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {editMode ? (
            <textarea value={editedLetter} onChange={e => setEditedLetter(e.target.value)}
              className="w-full min-h-[320px] bg-dark-card border border-white/10 rounded-xl p-4 text-gray-200 text-sm font-mono leading-relaxed focus:border-primary focus:outline-none resize-none" />
          ) : (
            <div className="bg-white/5 border border-white/10 rounded-xl p-5">
              <pre className="text-gray-200 text-[12.5px] font-mono leading-relaxed whitespace-pre-wrap">
                {editedLetter}
              </pre>
            </div>
          )}
          {editMode && (
            <p className="text-xs text-gray-600 mt-2 text-center">
              You are editing the draft. Changes will be saved on submission.
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-white/10 flex-shrink-0">
          <div className="grid grid-cols-2 gap-3 mb-2">
            <button onClick={() => downloadLetterAsPDF(editedLetter, refId)}
              className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/5 border border-white/10 text-gray-300 text-sm font-semibold hover:bg-white/10 transition-all">
              <Download size={15} />
              Download PDF
            </button>
            {!isHistory ? (
              <button onClick={() => onApprove(editedLetter)}
                className="btn-primary flex items-center justify-center gap-2 py-3 text-sm">
                <Send size={15} />
                Submit Grievance
              </button>
            ) : (
              <button onClick={onClose}
                className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/5 border border-white/10 text-gray-300 text-sm font-semibold">
                Close
              </button>
            )}
          </div>
          {!isHistory && (
            <p className="text-center text-[11px] text-gray-600">
              Saved to Firestore database after submission · Download available any time
            </p>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}

// ── Grievance Detail Sheet ────────────────────────────────────────────────────
const GrievanceDetailSheet = ({ grievance, onClose, onDelete, onStatusChange, onViewLetter }) => {
  const sc = STATUS_CONFIG[grievance.status] || STATUS_CONFIG['Submitted']
  const [delConfirm, setDelConfirm] = useState(false)

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-end justify-center"
      onClick={onClose}>
      <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28 }}
        className="w-full max-w-2xl max-h-[85vh] flex flex-col glass-card rounded-b-none rounded-t-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}>

        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        <div className="flex items-center justify-between px-5 py-3 flex-shrink-0">
          <div>
            <h3 className="text-white font-bold text-base">{grievance.issueType}</h3>
            <p className="text-xs font-mono text-gray-500">{grievance.id}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg bg-white/5 text-gray-400 hover:text-white">
            <X size={15} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-5 space-y-4">
          {/* Status + platform */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white/5 rounded-xl p-3">
              <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Status</div>
              <div className={`flex items-center gap-1.5 text-sm font-bold ${sc.color}`}>
                <div className={`w-2 h-2 rounded-full ${sc.dot}`} />
                {grievance.status}
              </div>
            </div>
            <div className="bg-white/5 rounded-xl p-3">
              <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Platform</div>
              <div className="text-sm font-bold text-white">{grievance.platform}</div>
            </div>
          </div>

          {/* Details */}
          <div className="bg-white/5 rounded-xl p-4 space-y-2">
            {[
              ['Description', grievance.description],
              ['Order / Trip ID', grievance.orderId],
              ['Amount Disputed', grievance.amount ? `₹${grievance.amount}` : null],
              ['Incident Date', grievance.incidentDate],
              ['Submitted', grievance.createdAt ? new Date(grievance.createdAt).toLocaleString('en-IN') : null],
              ['Database', grievance.firestoreId ? `✅ Firestore (${grievance.firestoreId.slice(0,8)}…)` : '📱 Local Storage'],
            ].map(([label, value]) => value ? (
              <div key={label} className="flex gap-2">
                <span className="text-xs text-gray-500 w-28 flex-shrink-0">{label}</span>
                <span className="text-xs text-gray-200 flex-1 break-words">{value}</span>
              </div>
            ) : null)}
          </div>

          {/* Evidence photo */}
          {grievance.photoUrl && (
            <div>
              <div className="text-xs text-gray-500 mb-2 uppercase tracking-wider">Evidence Photo</div>
              <img src={grievance.photoUrl} alt="evidence"
                className="w-full max-h-40 object-cover rounded-xl border border-white/10" />
            </div>
          )}

          {/* Timeline */}
          <div>
            <div className="text-xs text-gray-500 mb-3 uppercase tracking-wider flex items-center gap-2">
              <Clock size={12} />
              Status Timeline
            </div>
            <GrievanceTimeline timeline={grievance.timeline || []} />
          </div>

          {/* Status change (demo controls) */}
          <div>
            <div className="text-xs text-gray-500 mb-2 uppercase tracking-wider">Update Status (Demo)</div>
            <div className="flex flex-wrap gap-2">
              {STATUS_FLOW.filter(s => s !== grievance.status).map(status => {
                const c = STATUS_CONFIG[status]
                return (
                  <button key={status} onClick={() => onStatusChange(grievance.id, status)}
                    className={`text-xs px-3 py-1.5 rounded-lg font-semibold border transition-colors ${c.color} ${c.bg} ${c.border} hover:opacity-80`}>
                    → {status}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => onViewLetter(grievance)}
              className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/5 border border-white/10 text-gray-300 text-sm font-semibold hover:bg-white/10 transition-all">
              <Eye size={14} />
              View Letter
            </button>
            <button onClick={() => downloadLetterAsPDF(grievance.letter, grievance.id)}
              className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/5 border border-white/10 text-gray-300 text-sm font-semibold hover:bg-white/10 transition-all">
              <Download size={14} />
              Download PDF
            </button>
          </div>

          {/* Delete */}
          {!delConfirm ? (
            <button onClick={() => setDelConfirm(true)}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-danger/5 border border-danger/20 text-danger text-sm font-semibold hover:bg-danger/10 transition-all">
              <Trash2 size={14} />
              Delete Grievance
            </button>
          ) : (
            <div className="p-4 rounded-xl bg-danger/10 border border-danger/30">
              <p className="text-sm text-danger font-semibold mb-3 text-center">
                Delete from database permanently?
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setDelConfirm(false)}
                  className="py-2 rounded-xl bg-white/5 border border-white/10 text-gray-300 text-sm font-semibold">
                  Cancel
                </button>
                <button onClick={() => { onDelete(grievance.id); onClose() }}
                  className="py-2 rounded-xl bg-danger text-white text-sm font-bold">
                  Yes, Delete
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────
const ReportsPage = () => {
  const { user } = useAuth()

  // Form
  const [issueType,    setIssueType]    = useState(ISSUE_TYPES[0])
  const [platform,     setPlatform]     = useState('Swiggy')
  const [description,  setDescription]  = useState('')
  const [orderId,      setOrderId]      = useState('')
  const [amount,       setAmount]       = useState('')
  const [incidentDate, setIncidentDate] = useState('')
  const [photoFile,    setPhotoFile]    = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [inputMode,    setInputMode]    = useState('text')
  const [isRecording,  setIsRecording]  = useState(false)

  // Generation
  const [generating,   setGenerating]   = useState(false)
  const [draftLetter,  setDraftLetter]  = useState(null)
  const [showPreview,  setShowPreview]  = useState(false)

  // History
  const [grievances,   setGrievances]   = useState([])
  const [loading,      setLoading]      = useState(true)
  const [dbConnected,  setDbConnected]  = useState(false)
  const [searchQuery,  setSearchQuery]  = useState('')
  const [activeTab,    setActiveTab]    = useState('new')
  const [detailItem,   setDetailItem]   = useState(null)
  const [letterItem,   setLetterItem]   = useState(null)

  // Uploading
  const [uploading,    setUploading]    = useState(false)

  // Toast
  const [toast,        setToast]        = useState(null)
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  // ── Load + subscribe ──
  useEffect(() => {
    if (!user?.id) return
    let unsub = null

    const init = async () => {
      setLoading(true)
      // Load initial data (handles offline too)
      try {
        const data = await getGrievances(user.id)
        setGrievances(data)
      } catch {
        setGrievances(getLocalGrievances(user.id))
      } finally {
        setLoading(false)
      }

      // Try to attach real-time listener
      unsub = await subscribeToGrievances(user.id, (live) => {
        setGrievances(live)
        setDbConnected(true)
      })
      if (unsub) setDbConnected(true)
    }

    init()
    return () => { if (unsub) unsub() }
  }, [user?.id])

  // ── Handle photo select ──
  const handlePhotoSelect = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  // ── Generate complaint ──
  const handleGenerate = useCallback(async () => {
    if (!description.trim()) return
    setGenerating(true)
    try {
      const result = await generateComplaint({ userInput: description, issueType, platform, user, orderId, amount, date: incidentDate })
      setDraftLetter(result.letter)
      setShowPreview(true)
    } catch {
      showToast('Failed to generate complaint. Check your API key.', 'error')
    } finally {
      setGenerating(false)
    }
  }, [description, issueType, platform, user, orderId, amount, incidentDate])

  // ── Approve & save ──
  const handleApprove = async (finalLetter) => {
    setUploading(true)
    try {
      // Upload photo first (if any)
      let photoUrl  = null
      let photoPath = null
      if (photoFile) {
        const uploaded = await uploadEvidencePhoto(user.id, photoFile)
        photoUrl  = uploaded?.url || null
        photoPath = uploaded?.path || null
      }

      const record = await saveGrievance(user.id, {
        issueType, platform, description,
        orderId, amount, incidentDate, letter: finalLetter,
        photoUrl, photoPath
      })

      // Update UI immediately (realtime listener will sync if Firestore connected)
      setGrievances(prev => [record, ...prev.filter(g => g.id !== record.id)])
      setShowPreview(false)
      showToast('Grievance saved to database!')
      setActiveTab('history')

      // Reset form
      setDescription(''); setOrderId(''); setAmount('')
      setIncidentDate(''); setPhotoFile(null); setPhotoPreview(null); setDraftLetter(null)
    } catch (err) {
      showToast('Save failed: ' + err.message, 'error')
    } finally {
      setUploading(false)
    }
  }

  // ── Delete ──
  const handleDelete = async (grievanceId) => {
    try {
      const updated = await deleteGrievance(user.id, grievanceId)
      setGrievances(updated)
      showToast('Grievance deleted.')
    } catch { showToast('Delete failed.', 'error') }
  }

  // ── Status update ──
  const handleStatusChange = async (grievanceId, newStatus) => {
    try {
      const updated = await updateGrievanceStatus(user.id, grievanceId, newStatus, `Status updated to ${newStatus}`)
      setGrievances(updated)
      // Refresh detail
      setDetailItem(prev => prev ? { ...prev, ...updated.find(g => g.id === prev.id) } : null)
      showToast(`Status updated to "${newStatus}"`)
    } catch { showToast('Status update failed.', 'error') }
  }

  const filtered = grievances.filter(g =>
    !searchQuery ||
    g.issueType?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    g.platform?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    g.id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    g.description?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="space-y-5 pb-4">

      {/* Modals */}
      <AnimatePresence>
        {showPreview && draftLetter && (
          <LetterPreviewModal letter={draftLetter} platform={platform}
            onClose={() => setShowPreview(false)} onApprove={handleApprove} />
        )}
        {letterItem && (
          <LetterPreviewModal letter={letterItem.letter} platform={letterItem.platform}
            refId={letterItem.id} isHistory onClose={() => setLetterItem(null)}
            onApprove={() => {}} />
        )}
        {detailItem && (
          <GrievanceDetailSheet grievance={detailItem}
            onClose={() => setDetailItem(null)}
            onDelete={handleDelete}
            onStatusChange={handleStatusChange}
            onViewLetter={(g) => { setDetailItem(null); setLetterItem(g) }} />
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: -50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -50 }}
            className={`fixed top-20 left-1/2 -translate-x-1/2 z-[200] flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm shadow-lg whitespace-nowrap
              ${toast.type === 'error' ? 'bg-danger text-white' : 'bg-primary text-dark'}`}>
            {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Reports</h1>
          <p className="text-gray-400 text-sm">AI-powered grievance submission</p>
        </div>
        {/* DB status indicator */}
        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border mt-1
          ${dbConnected ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-white/5 border-white/10 text-gray-500'}`}>
          {dbConnected ? <Wifi size={12} /> : <WifiOff size={12} />}
          {dbConnected ? 'Firestore Live' : 'Local Mode'}
        </div>
      </motion.div>

      {/* Search */}
      <div className="relative">
        <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
        <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search grievances by issue, platform, ID…"
          className="w-full bg-dark-card border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white text-sm placeholder-gray-600 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30 transition-all" />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-dark-card rounded-xl border border-white/10">
        {[
          { key: 'new',     label: '+ New Report' },
          { key: 'history', label: `History (${grievances.length})` }
        ].map(({ key, label }) => (
          <button key={key} onClick={() => setActiveTab(key)}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200
              ${activeTab === key ? 'bg-primary text-dark' : 'text-gray-400 hover:text-white'}`}>
            {label}
          </button>
        ))}
      </div>

      {/* ── NEW REPORT ── */}
      {activeTab === 'new' && (
        <div className="space-y-4">

          {/* Input card */}
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-primary/20 flex items-center justify-center">
                  <Plus size={14} className="text-primary" />
                </div>
                <span className="text-white font-bold text-sm">Describe Your Issue</span>
              </div>
              <div className="flex gap-1 p-1 bg-dark rounded-lg border border-white/10">
                {['text', 'voice'].map(m => (
                  <button key={m} onClick={() => setInputMode(m)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-all
                      ${inputMode === m ? 'bg-primary text-dark' : 'text-gray-500 hover:text-white'}`}>
                    {m === 'voice' ? '🎤 Voice' : '✏️ Text'}
                  </button>
                ))}
              </div>
            </div>

            {inputMode === 'voice' ? (
              <>
                <VoiceRecorder
                  onTranscript={text => { setDescription(text); setInputMode('text') }}
                  onRecording={setIsRecording} />
                <p className="text-center text-xs text-gray-600">
                  Gemini AI will transcribe your voice to text, then you can edit it
                </p>
              </>
            ) : (
              <textarea value={description} onChange={e => setDescription(e.target.value)}
                placeholder="Describe what happened in detail… (e.g. 'My payout for order #482 was ₹45 but app showed ₹65. This happened Nov 14 between 20:00–23:00.')"
                rows={5}
                className="w-full bg-dark-card/80 border border-white/10 rounded-xl p-4 text-white text-sm placeholder-gray-600 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30 transition-all resize-none leading-relaxed" />
            )}
          </div>

          {/* Details card */}
          <div className="glass-card p-5 space-y-4">
            <h3 className="text-white font-bold text-sm flex items-center gap-2">
              <AlertCircle size={14} className="text-primary" />
              Incident Details
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-gray-500 mb-1.5 block uppercase tracking-wider">Platform</label>
                <select value={platform} onChange={e => setPlatform(e.target.value)}
                  className="w-full bg-dark-card border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:border-primary focus:outline-none transition-all">
                  {PLATFORMS.map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] text-gray-500 mb-1.5 block uppercase tracking-wider">Issue Type</label>
                <select value={issueType} onChange={e => setIssueType(e.target.value)}
                  className="w-full bg-dark-card border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:border-primary focus:outline-none transition-all">
                  {ISSUE_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-gray-500 mb-1.5 block uppercase tracking-wider">Order / Trip ID</label>
                <input value={orderId} onChange={e => setOrderId(e.target.value)}
                  placeholder="#482" type="text"
                  className="w-full bg-dark-card border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm placeholder-gray-600 focus:border-primary focus:outline-none transition-all" />
              </div>
              <div>
                <label className="text-[10px] text-gray-500 mb-1.5 block uppercase tracking-wider">Amount (₹)</label>
                <input value={amount} onChange={e => setAmount(e.target.value)}
                  placeholder="450" type="number"
                  className="w-full bg-dark-card border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm placeholder-gray-600 focus:border-primary focus:outline-none transition-all" />
              </div>
            </div>

            <div>
              <label className="text-[10px] text-gray-500 mb-1.5 block uppercase tracking-wider">Date of Incident</label>
              <input value={incidentDate} onChange={e => setIncidentDate(e.target.value)} type="date"
                className="w-full bg-dark-card border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:border-primary focus:outline-none transition-all" />
            </div>

            {/* Photo upload */}
            <div>
              <label className="text-[10px] text-gray-500 mb-1.5 block uppercase tracking-wider">Evidence Photo (Optional)</label>
              <label className="flex items-center gap-3 p-3 rounded-xl border border-dashed border-white/20 hover:border-primary/50 cursor-pointer transition-colors group">
                <Upload size={15} className="text-gray-500 group-hover:text-primary transition-colors flex-shrink-0" />
                <span className="text-sm text-gray-500 group-hover:text-gray-300 transition-colors">
                  {photoFile ? photoFile.name : 'Upload screenshot or photo — saved to Firebase Storage'}
                </span>
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoSelect} />
              </label>
              {photoPreview && (
                <div className="mt-2 flex items-center gap-3">
                  <img src={photoPreview} alt="evidence" className="w-14 h-14 rounded-xl object-cover border border-white/10" />
                  <div className="flex-1">
                    <p className="text-xs text-gray-400">{photoFile?.name}</p>
                    <p className="text-[10px] text-gray-600 mt-0.5">Will upload to Firebase Storage on submit</p>
                  </div>
                  <button onClick={() => { setPhotoFile(null); setPhotoPreview(null) }}
                    className="text-gray-500 hover:text-danger transition-colors">
                    <X size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Generate button */}
          <motion.button onClick={handleGenerate}
            disabled={!description.trim() || generating || isRecording}
            whileTap={{ scale: 0.97 }}
            className="w-full btn-primary flex items-center justify-center gap-3 py-4 text-base font-bold disabled:opacity-40 disabled:cursor-not-allowed relative overflow-hidden">
            <motion.div className="absolute inset-0 bg-white/10 -skew-x-12"
              animate={{ x: ['-100%', '200%'] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'linear' }} />
            {generating
              ? <><RefreshCw size={18} className="animate-spin" /> Generating AI Complaint Draft…</>
              : <><Sparkles size={18} /> Generate AI Complaint Letter</>}
          </motion.button>
          <p className="text-center text-xs text-gray-600">
            Gemini AI generates a legal-grade letter · You review + edit before saving to Firestore
          </p>

          {/* Community Pulse */}
          <div className="glass-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Zap size={15} className="text-danger" />
              <h3 className="text-white font-bold text-sm">Community Pulse</h3>
              <div className="w-2 h-2 rounded-full bg-danger animate-pulse ml-auto" />
            </div>
            {[
              { icon: '📉', color: 'text-danger',  title: 'Low Pay Alert',   desc: '50 riders report low pay at Hebbal Junction in the last 2 hours.' },
              { icon: '✅', color: 'text-primary', title: 'Route Resolved',  desc: 'Bannerghatta Road construction block updated on live maps.' }
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-white/5 mb-2 last:mb-0">
                <span className="text-xl flex-shrink-0">{item.icon}</span>
                <div>
                  <div className={`text-sm font-semibold ${item.color}`}>{item.title}</div>
                  <p className="text-xs text-gray-500 mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── HISTORY TAB ── */}
      {activeTab === 'history' && (
        <div className="space-y-3">
          {loading && (
            <div className="flex items-center justify-center py-12 gap-3 text-gray-500">
              <RefreshCw size={16} className="animate-spin" />
              <span className="text-sm">Loading from {dbConnected ? 'Firestore' : 'local storage'}…</span>
            </div>
          )}

          {!loading && filtered.length === 0 && (
            <div className="glass-card p-12 text-center">
              <FileText size={40} className="text-gray-700 mx-auto mb-4" />
              <h3 className="text-white font-bold mb-1">No Grievances Yet</h3>
              <p className="text-gray-500 text-sm">
                {searchQuery ? 'No results for your search.' : 'Submit your first grievance to see it here.'}
              </p>
            </div>
          )}

          <AnimatePresence>
            {filtered.map((g, idx) => {
              const sc = STATUS_CONFIG[g.status] || STATUS_CONFIG['Submitted']
              return (
                <motion.div key={g.id}
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12, height: 0 }}
                  transition={{ delay: Math.min(idx * 0.04, 0.2) }}
                  className="glass-card p-4 cursor-pointer hover:border-primary/20 transition-all"
                  onClick={() => setDetailItem(g)}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <div className={`flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full border ${sc.color} ${sc.bg} ${sc.border}`}>
                          <div className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                          {g.status}
                        </div>
                        <span className="text-[10px] text-gray-600 font-mono">{g.id}</span>
                        {g.firestoreId && (
                          <span className="text-[9px] text-primary/60 font-mono">🔥 DB</span>
                        )}
                      </div>
                      <h4 className="text-white font-semibold text-sm truncate">{g.issueType}</h4>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {g.platform} · {g.createdAt ? new Date(g.createdAt).toLocaleDateString('en-IN') : ''}
                        {g.orderId ? ` · ${g.orderId}` : ''}
                      </p>
                      {g.description && (
                        <p className="text-xs text-gray-600 mt-1 line-clamp-2 leading-relaxed">{g.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {g.photoUrl && <div className="w-8 h-8 rounded-lg overflow-hidden border border-white/10">
                        <img src={g.photoUrl} alt="" className="w-full h-full object-cover" />
                      </div>}
                      <ChevronRight size={15} className="text-gray-600" />
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}

export default ReportsPage
