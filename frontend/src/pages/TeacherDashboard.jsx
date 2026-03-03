import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchSubmissions, evaluateSubmission } from '../services/api'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export default function TeacherDashboard() {
    const navigate = useNavigate()

    const [submissions, setSubmissions] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    // Per-row evaluation state: { [id]: { score, feedback, saving, saved, error } }
    const [evalState, setEvalState] = useState({})

    // Search / filter
    const [search, setSearch] = useState('')

    const load = () => {
        setLoading(true)
        setError('')
        fetchSubmissions()
            .then((res) => {
                setSubmissions(res.data.submissions || [])
            })
            .catch((err) => {
                if (err?.response?.status === 401) {
                    localStorage.removeItem('token')
                    navigate('/teacher/login')
                } else {
                    setError('Failed to load submissions. Is the backend running?')
                }
            })
            .finally(() => setLoading(false))
    }

    useEffect(() => { load() }, [])   // eslint-disable-line react-hooks/exhaustive-deps

    const handleLogout = () => {
        localStorage.removeItem('token')
        navigate('/teacher/login')
    }

    const getEval = (id) => evalState[id] || { score: '', feedback: '' }
    const setEval = (id, patch) =>
        setEvalState((prev) => ({ ...prev, [id]: { ...getEval(id), ...patch } }))

    // Pre-fill if already evaluated
    useEffect(() => {
        submissions.forEach((s) => {
            if (s.score !== null && s.score !== undefined) {
                setEvalState((prev) => ({
                    ...prev,
                    [s.id]: { score: String(s.score), feedback: s.feedback || '', saving: false, saved: false, error: '' },
                }))
            }
        })
    }, [submissions])

    const handleSave = async (id) => {
        const ev = getEval(id)
        const score = parseInt(ev.score, 10)
        if (isNaN(score) || score < 0 || score > 10) {
            setEval(id, { error: 'Score must be 0–10.' })
            return
        }
        setEval(id, { saving: true, error: '', saved: false })
        try {
            await evaluateSubmission(id, score, ev.feedback || '')
            setEval(id, { saving: false, saved: true })
            // Refresh list
            load()
        } catch {
            setEval(id, { saving: false, error: 'Save failed. Try again.' })
        }
    }

    // Filtered list
    const filtered = submissions.filter((s) => {
        const q = search.toLowerCase()
        return (
            !q ||
            s.student_name.toLowerCase().includes(q) ||
            s.student_email.toLowerCase().includes(q) ||
            (s.japanese_text || '').includes(q)
        )
    })

    const evaluated = submissions.filter((s) => s.score !== null && s.score !== undefined).length
    const pending = submissions.length - evaluated

    // ── Helper ────────────────────────────────────────────────────────────────
    const scoreColor = (score) => {
        if (score === null || score === undefined) return 'text-white/30'
        if (score >= 8) return 'text-emerald-400'
        if (score >= 5) return 'text-yellow-400'
        return 'text-red-400'
    }

    const scoreBg = (score) => {
        if (score === null || score === undefined) return 'bg-white/5'
        if (score >= 8) return 'bg-emerald-500/10 border-emerald-500/30'
        if (score >= 5) return 'bg-yellow-500/10 border-yellow-500/30'
        return 'bg-red-500/10 border-red-500/30'
    }

    return (
        <div className="min-h-screen bg-ink-900">
            {/* ── Navbar ──────────────────────────────────────────────────────────── */}
            <header className="sticky top-0 z-30 bg-ink-800/80 backdrop-blur-lg border-b border-white/10 px-6 py-4">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl">🌸</span>
                        <div>
                            <h1 className="text-lg font-bold text-white leading-none">Sakura Speak</h1>
                            <p className="text-xs text-white/40">Teacher Dashboard</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            id="btn-refresh"
                            onClick={load}
                            className="btn-secondary px-4 py-2 text-sm"
                            disabled={loading}
                        >
                            {loading ? '⏳' : '↻'} Refresh
                        </button>
                        <button
                            id="btn-logout"
                            onClick={handleLogout}
                            className="btn-secondary px-4 py-2 text-sm text-red-400 border-red-500/30"
                        >
                            Logout
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 py-8">
                {/* ── Stats bar ───────────────────────────────────────────── */}
                <div className="grid grid-cols-3 gap-4 mb-8 animate-fadeIn">
                    {[
                        { label: 'Total Submissions', value: submissions.length, icon: '📋', color: 'text-white' },
                        { label: 'Evaluated', value: evaluated, icon: '✅', color: 'text-emerald-400' },
                        { label: 'Pending', value: pending, icon: '⏳', color: 'text-yellow-400' },
                    ].map((stat) => (
                        <div key={stat.label} className="glass p-5 text-center">
                            <div className="text-3xl mb-1">{stat.icon}</div>
                            <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
                            <div className="text-white/40 text-xs mt-0.5">{stat.label}</div>
                        </div>
                    ))}
                </div>

                {/* ── Search bar ──────────────────────────────────────────── */}
                <div className="mb-6 animate-fadeIn">
                    <input
                        id="search-submissions"
                        type="text"
                        className="input max-w-md"
                        placeholder="🔍  Search by name, email or phrase…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                {/* ── Error ───────────────────────────────────────────────── */}
                {error && (
                    <div className="glass border-red-500/30 bg-red-500/10 p-4 rounded-xl text-red-400 text-sm mb-6 animate-fadeIn">
                        ⚠️ {error}
                    </div>
                )}

                {/* ── Loading skeleton ─────────────────────────────────────── */}
                {loading && (
                    <div className="space-y-4">
                        {[1, 2, 3].map((n) => (
                            <div key={n} className="glass p-6 animate-pulse">
                                <div className="h-4 bg-white/10 rounded w-1/3 mb-3" />
                                <div className="h-3 bg-white/5 rounded w-1/2 mb-2" />
                                <div className="h-3 bg-white/5 rounded w-1/4" />
                            </div>
                        ))}
                    </div>
                )}

                {/* ── Submission cards ─────────────────────────────────────── */}
                {!loading && filtered.length === 0 && (
                    <div className="glass p-12 text-center text-white/40 animate-fadeIn">
                        <div className="text-4xl mb-3">📭</div>
                        <p>{search ? 'No submissions match your search.' : 'No submissions yet.'}</p>
                    </div>
                )}

                <div className="space-y-5">
                    {filtered.map((sub, idx) => {
                        const ev = getEval(sub.id)
                        return (
                            <div
                                key={sub.id}
                                id={`submission-${sub.id}`}
                                className="glass p-6 animate-fadeIn"
                                style={{ animationDelay: `${idx * 0.04}s` }}
                            >
                                <div className="flex flex-wrap gap-6 items-start justify-between">
                                    {/* ── Left: student info + phrase ──────────────── */}
                                    <div className="flex-1 min-w-[240px] space-y-2">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-lg font-semibold text-white">{sub.student_name}</span>
                                            {sub.score !== null && sub.score !== undefined ? (
                                                <span className={`text-xs px-2 py-0.5 rounded-full border glass ${scoreBg(sub.score)} ${scoreColor(sub.score)} font-bold`}>
                                                    {sub.score}/10
                                                </span>
                                            ) : (
                                                <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-white/30">
                                                    Not evaluated
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-white/50 text-sm">{sub.student_email}
                                            {sub.student_phone && <span className="ml-3 text-white/30">📞 {sub.student_phone}</span>}
                                        </p>

                                        {/* Phrase */}
                                        <div className="mt-3 p-3 bg-white/5 rounded-xl border border-white/10">
                                            <p className="text-sm text-white/40 mb-0.5">Phrase</p>
                                            <p className="text-white font-medium" lang="ja">{sub.japanese_text}</p>
                                            <p className="text-white/40 text-xs italic">{sub.english_meaning}</p>
                                        </div>

                                        {/* Timestamps */}
                                        <p className="text-white/30 text-xs">
                                            Submitted: {new Date(sub.submitted_at).toLocaleString()}
                                            {sub.evaluated_at && (
                                                <span className="ml-3">· Evaluated: {new Date(sub.evaluated_at).toLocaleString()}</span>
                                            )}
                                        </p>
                                    </div>

                                    {/* ── Centre: audio player ─────────────────────── */}
                                    <div className="flex-1 min-w-[240px]">
                                        <p className="label mb-2">Audio Recording</p>
                                        <audio
                                            id={`audio-submission-${sub.id}`}
                                            src={`${API_BASE}${sub.audio_url}`}
                                            controls
                                            className="w-full rounded-xl"
                                            style={{ accentColor: '#ff3d6e' }}
                                        />
                                    </div>

                                    {/* ── Right: evaluation form ───────────────────── */}
                                    <div className="flex-1 min-w-[220px] space-y-3">
                                        <p className="label">Evaluation</p>

                                        <div>
                                            <label htmlFor={`score-${sub.id}`} className="text-xs text-white/40 mb-1 block">
                                                Score (0–10)
                                            </label>
                                            <input
                                                id={`score-${sub.id}`}
                                                type="number"
                                                min="0"
                                                max="10"
                                                className="input w-28 text-center text-xl font-bold"
                                                placeholder="–"
                                                value={ev.score}
                                                onChange={(e) => setEval(sub.id, { score: e.target.value, saved: false })}
                                            />
                                        </div>

                                        <div>
                                            <label htmlFor={`feedback-${sub.id}`} className="text-xs text-white/40 mb-1 block">
                                                Feedback
                                            </label>
                                            <textarea
                                                id={`feedback-${sub.id}`}
                                                rows={3}
                                                className="input resize-none text-sm"
                                                placeholder="Great pronunciation on the first syllable…"
                                                value={ev.feedback}
                                                onChange={(e) => setEval(sub.id, { feedback: e.target.value, saved: false })}
                                            />
                                        </div>

                                        {ev.error && (
                                            <p className="text-red-400 text-xs">{ev.error}</p>
                                        )}

                                        <button
                                            id={`btn-save-${sub.id}`}
                                            className={`btn-primary w-full py-2.5 text-sm ${ev.saved ? '!from-emerald-600 !to-emerald-700 !shadow-emerald-500/20' : ''}`}
                                            onClick={() => handleSave(sub.id)}
                                            disabled={ev.saving}
                                        >
                                            {ev.saving ? '…Saving' : ev.saved ? '✓ Saved' : '💾 Save Evaluation'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </main>
        </div>
    )
}
