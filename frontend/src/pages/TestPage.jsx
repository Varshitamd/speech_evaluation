import { useState, useEffect } from 'react'
import AudioRecorder from '../components/AudioRecorder'
import { fetchPhrase, submitRecording } from '../services/api'

export default function TestPage() {
    const [phrase, setPhrase] = useState(null)
    const [loadingPhrase, setLoading] = useState(true)
    const [phraseError, setPhraseErr] = useState('')

    // Form state
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [phone, setPhone] = useState('')

    // Recording state
    const [audioBlob, setAudioBlob] = useState(null)

    // Submission state
    const [submitting, setSubmitting] = useState(false)
    const [success, setSuccess] = useState(false)
    const [submitError, setSubmitErr] = useState('')

    // Fetch phrase on mount
    useEffect(() => {
        fetchPhrase()
            .then((res) => setPhrase(res.data))
            .catch(() => setPhraseErr('Could not load the phrase. Make sure the backend is running.'))
            .finally(() => setLoading(false))
    }, [])

    const handleSubmit = async (e) => {
        e.preventDefault()
        setSubmitErr('')

        if (!audioBlob) {
            setSubmitErr('Please record your pronunciation before submitting.')
            return
        }
        if (!name.trim() || !email.trim()) {
            setSubmitErr('Name and email are required.')
            return
        }

        const formData = new FormData()
        formData.append('student_name', name.trim())
        formData.append('student_email', email.trim())
        formData.append('student_phone', phone.trim())
        formData.append('phrase_id', phrase.id)
        formData.append('audio', new File([audioBlob], 'recording.webm', { type: audioBlob.type }))

        setSubmitting(true)
        try {
            await submitRecording(formData)
            setSuccess(true)
        } catch (err) {
            setSubmitErr(err?.response?.data?.detail || 'Submission failed. Please try again.')
        } finally {
            setSubmitting(false)
        }
    }

    // ── Success screen ─────────────────────────────────────────────────────────
    if (success) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-ink-900 px-4">
                {/* Decorative blob */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute -top-40 -right-40 w-96 h-96 bg-sakura-500/20 rounded-full blur-3xl" />
                    <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-sakura-700/20 rounded-full blur-3xl" />
                </div>

                <div className="glass p-10 max-w-md w-full text-center animate-fadeIn relative z-10">
                    <div className="text-6xl mb-4">🎌</div>
                    <h1 className="text-2xl font-bold text-sakura-400 mb-2">ありがとうございます！</h1>
                    <p className="text-white/80 mb-1">Your recording has been submitted successfully.</p>
                    <p className="text-white/50 text-sm">A teacher will review and evaluate your pronunciation shortly.</p>
                    <div className="mt-8 p-4 bg-sakura-500/10 rounded-xl border border-sakura-500/20">
                        <p className="text-sakura-300 text-sm font-medium">Submitted by: <span className="text-white">{name}</span></p>
                    </div>
                </div>
            </div>
        )
    }

    // ── Main form ──────────────────────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-ink-900 px-4 py-12 relative">
            {/* Background blobs */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-[500px] h-[500px] bg-sakura-500/15 rounded-full blur-3xl" />
                <div className="absolute top-1/2 -left-40 w-96 h-96 bg-ink-700/60 rounded-full blur-3xl" />
                <div className="absolute -bottom-20 right-1/3 w-80 h-80 bg-sakura-800/20 rounded-full blur-3xl" />
            </div>

            <div className="max-w-xl mx-auto relative z-10">
                {/* Header */}
                <div className="text-center mb-10 animate-fadeIn">
                    <div className="text-5xl mb-3">🌸</div>
                    <h1 className="text-3xl font-extrabold bg-gradient-to-r from-sakura-300 to-sakura-500 bg-clip-text text-transparent">
                        Sakura Speak
                    </h1>
                    <p className="text-white/50 mt-2 text-sm">Japanese Pronunciation Screening Test</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Student info */}
                    <div className="glass p-6 space-y-4 animate-fadeIn" style={{ animationDelay: '0.05s' }}>
                        <h2 className="text-lg font-semibold text-white/90">Your Information</h2>

                        <div>
                            <label htmlFor="name" className="label">Full Name *</label>
                            <input
                                id="name"
                                type="text"
                                className="input"
                                placeholder="Tanaka Hanako"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>

                        <div>
                            <label htmlFor="email" className="label">Email Address *</label>
                            <input
                                id="email"
                                type="email"
                                className="input"
                                placeholder="student@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div>
                            <label htmlFor="phone" className="label">Phone Number <span className="text-white/30">(optional)</span></label>
                            <input
                                id="phone"
                                type="tel"
                                className="input"
                                placeholder="+91 98765 43210"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Phrase card */}
                    <div className="glass p-6 animate-fadeIn" style={{ animationDelay: '0.10s' }}>
                        <h2 className="text-lg font-semibold text-white/90 mb-4">Phrase to Read</h2>

                        {loadingPhrase && (
                            <div className="space-y-2 animate-pulse">
                                <div className="h-8 bg-white/10 rounded-lg w-3/4 mx-auto" />
                                <div className="h-4 bg-white/5 rounded-lg w-1/2 mx-auto" />
                            </div>
                        )}

                        {phraseError && (
                            <p className="text-red-400 text-sm text-center">{phraseError}</p>
                        )}

                        {phrase && !loadingPhrase && (
                            <div className="text-center">
                                {/* Level badge */}
                                <span className="inline-block px-3 py-0.5 text-xs font-semibold rounded-full bg-sakura-500/20 text-sakura-300 border border-sakura-500/30 mb-4">
                                    {phrase.level}
                                </span>

                                {/* Japanese phrase – large */}
                                <p className="text-4xl font-bold text-white mb-3 leading-snug" lang="ja">
                                    {phrase.japanese_text}
                                </p>

                                {/* English meaning */}
                                <p className="text-white/50 text-sm italic">"{phrase.english_meaning}"</p>
                            </div>
                        )}
                    </div>

                    {/* Recorder */}
                    <div className="animate-fadeIn" style={{ animationDelay: '0.15s' }}>
                        <h2 className="text-lg font-semibold text-white/90 mb-3">Record Your Pronunciation</h2>
                        <AudioRecorder onRecordingReady={setAudioBlob} />
                    </div>

                    {/* Error */}
                    {submitError && (
                        <div className="glass border-red-500/30 bg-red-500/10 p-4 rounded-xl text-red-400 text-sm text-center animate-fadeIn">
                            ⚠️ {submitError}
                        </div>
                    )}

                    {/* Submit */}
                    <button
                        id="btn-submit"
                        type="submit"
                        className="btn-primary w-full text-lg py-4 animate-fadeIn"
                        style={{ animationDelay: '0.20s' }}
                        disabled={submitting || !audioBlob || loadingPhrase}
                    >
                        {submitting ? (
                            <span className="flex items-center gap-2">
                                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                                </svg>
                                Submitting…
                            </span>
                        ) : (
                            '🎌 Submit Recording'
                        )}
                    </button>
                </form>
            </div>
        </div>
    )
}
