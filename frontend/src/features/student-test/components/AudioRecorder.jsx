import { useState, useRef, useEffect } from 'react'
import { toRomaji } from 'wanakana'
import { convertToRomaji } from '../api/submitRecording'

const MAX_RETAKES = 3   // Total attempts allowed (1 first try + 2 retakes)

// Browser Speech Recognition (Web Speech API)
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition

export default function AudioRecorder({ onRecordingReady, audioBlob, disabled = false, studentEmail = '' }) {
    const [permission, setPermission]     = useState(null)
    const [recording, setRecording]       = useState(false)
    const [audioURL, setAudioURL]         = useState(null)
    const [duration, setDuration]         = useState(0)
    const [error, setError]               = useState('')
    const [recognitionError, setRecError] = useState('')

    const getStorageKey = (email) => `sakura_attempts_${(email || '').trim().toLowerCase()}`

    // attemptCount = total number of started recordings (persisted)
    const [attemptCount, setAttemptCount] = useState(() => {
        const key = getStorageKey(studentEmail)
        if (studentEmail) {
            const saved = localStorage.getItem(key)
            if (saved !== null) return parseInt(saved, 10)
        }
        const savedSession = sessionStorage.getItem('sakura_attempt_count')
        return savedSession !== null ? parseInt(savedSession, 10) : 0
    })

    useEffect(() => {
        if (studentEmail) {
            const key = getStorageKey(studentEmail)
            const saved = localStorage.getItem(key)
            if (saved !== null) {
                setAttemptCount(parseInt(saved, 10))
            } else {
                setAttemptCount(0)
            }
        }
    }, [studentEmail])

    useEffect(() => {
        if (studentEmail) {
            const key = getStorageKey(studentEmail)
            localStorage.setItem(key, attemptCount)
        }
        sessionStorage.setItem('sakura_attempt_count', attemptCount)
    }, [attemptCount, studentEmail])

    // Derived values
    const retakesLeft = Math.max(0, MAX_RETAKES - Math.max(1, attemptCount))
    const hasRecorded = attemptCount > 0

    // Transcription state
    const [liveText, setLiveText]         = useState('')   // live interim text while recording
    const [finalText, setFinalText]       = useState('')   // frozen text shown in playback panel
    const [romajiText, setRomajiText]     = useState('')   // accurate romaji from backend

    const mediaRecorderRef  = useRef(null)
    const chunksRef         = useRef([])
    const timerRef          = useRef(null)
    const streamRef         = useRef(null)
    const recognitionRef    = useRef(null)
    const historyRef        = useRef('')     
    const currentFinalRef   = useRef('')     

    useEffect(() => {
        return () => {
            clearInterval(timerRef.current)
            streamRef.current?.getTracks().forEach((t) => t.stop())
            recognitionRef.current?.stop()
        }
    }, [])

    // ── Mic ─────────────────────────────────────────────────────────────────────
    const requestMic = async () => {
        setError('')
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            streamRef.current = stream
            setPermission('granted')
        } catch {
            setPermission('denied')
            setError('Microphone access denied. Please allow it in settings.')
        }
    }

    // ── Speech Recognition ───────────────────────────────────────────────────────
    const startSpeechRecognition = () => {
        if (!SpeechRecognition) return   // browser doesn't support it — graceful degradation

        historyRef.current = ''
        currentFinalRef.current = ''
        setLiveText('')

        const recognition = new SpeechRecognition()
        recognition.lang = 'ja-JP'          // Japanese — matches the app's language
        recognition.continuous = true
        recognition.interimResults = true

        recognition.onresult = (event) => {
            let sessionFinal = ''
            let sessionInterim = ''

            for (let i = 0; i < event.results.length; i++) {
                if (event.results[i].isFinal) {
                    sessionFinal += event.results[i][0].transcript
                } else {
                    sessionInterim += event.results[i][0].transcript
                }
            }
            
            currentFinalRef.current = sessionFinal
            const fullText = (historyRef.current + sessionFinal + sessionInterim).trim()
            setLiveText(fullText)
        }

        recognition.onerror = (err) => {
            console.error("Speech recognition error:", err.error)
            if (err.error === 'no-speech') {
                setRecError('No speech detected. Try again.')
            } else if (err.error === 'network') {
                setRecError('Network error. Speech recognition requires internet.')
            } else if (err.error === 'not-allowed') {
                setRecError('Microphone permission blocked.')
            }
        }

        recognition.onend = () => {
            // Before instance ends, move its final results to history
            historyRef.current += currentFinalRef.current
            currentFinalRef.current = ''

            // If we're still in a recording session, restart (continuous workaround for some browsers)
            if (mediaRecorderRef.current?.state === 'recording') {
                try { 
                    recognition.start() 
                    recognitionRef.current = recognition
                } catch {}
            }
        }

        try {
            recognition.start()
            recognitionRef.current = recognition
        } catch (e) {
            console.error("Failed to start recognition:", e)
        }
    }

    const stopSpeechRecognition = async () => {
        recognitionRef.current?.stop()
        recognitionRef.current = null
        
        // Freeze whatever was captured from both history and current session
        const text = (historyRef.current + currentFinalRef.current).trim() || liveText.trim()
        setFinalText(text)
        setLiveText('')
        setRomajiText('')

        // Get accurate romaji from backend if we have text
        if (text) {
            try {
                const res = await convertToRomaji(text)
                if (res.data?.romaji) {
                    setRomajiText(res.data.romaji)
                } else {
                    setRomajiText(toRomaji(text)) // fallback
                }
            } catch (err) {
                console.error("Romaji conversion failed:", err)
                setRomajiText(toRomaji(text)) // fallback
            }
        }
    }

    // ── Recording controls ───────────────────────────────────────────────────────
    const toggleRecording = async () => {
        if (disabled && !recording) return;
        if (attemptCount >= MAX_RETAKES && !recording) return;

        if (permission !== 'granted') {
            await requestMic()
            if (!streamRef.current) return
        }
        if (recording) {
            stopRecording()
        } else {
            startRecording()
        }
    }

    const startRecording = () => {
        if (!streamRef.current) return
        chunksRef.current = []
        setAudioURL(null)
        setFinalText('')
        setLiveText('')
        setRomajiText('')
        setRecError('')
        setDuration(0)

        const mimeType = getSupportedMimeType()
        const mediaRecorder = new MediaRecorder(streamRef.current, mimeType ? { mimeType } : {})
        mediaRecorderRef.current = mediaRecorder

        mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunksRef.current.push(e.data)
        }

        mediaRecorder.onstop = () => {
            const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' })
            const url = URL.createObjectURL(blob)
            setAudioURL(url)
            onRecordingReady(blob)

            // Every completed recording increments the attempt counter.
            // Attempt counter increment moved to startRecording to prevent refresh exploits
        }

        // Increment the attempt counter as soon as recording starts.
        // This ensures the attempt is counted even if the user refreshes the page mid-recording.
        setAttemptCount(c => c + 1)

        mediaRecorder.start(100)
        setRecording(true)
        timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000)
        startSpeechRecognition()
    }

    const stopRecording = () => {
        stopSpeechRecognition()
        mediaRecorderRef.current?.stop()
        clearInterval(timerRef.current)
        setRecording(false)
    }

    const retake = () => {
        if (attemptCount >= MAX_RETAKES) return
        // Just clear the UI — the next recording's start will increment attemptCount
        setAudioURL(null)
        setFinalText('')
        setLiveText('')
        setRomajiText('')
        setDuration(0)
        onRecordingReady(null)
        historyRef.current = ''
        currentFinalRef.current = ''
    }

    const formatTime = (s) =>
        `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

    const canRetake = attemptCount > 0 && attemptCount < MAX_RETAKES

    // ── Denied ─────────────────────────────────────────────────────────────────
    if (permission === 'denied') {
        return (
            <div className="p-6 text-center text-red-500 bg-red-50 rounded-2xl border border-red-100">
                <p className="text-sm font-bold">Microphone blocked</p>
                <p className="text-xs mt-1">{error}</p>
            </div>
        )
    }

    return (
        <div className="flex flex-col md:flex-row items-start gap-8 px-2">

            {/* ── Left mic illustration ───────────────────────────────────────── */}
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center mt-1">
                <div className={`absolute inset-0 rounded-full opacity-60 ${recording ? 'bg-red-100 animate-pulse' : 'bg-sakura-100 animate-pulse-ring'}`} />
                <div className={`absolute inset-2 rounded-full opacity-40 ${recording ? 'bg-red-200' : 'bg-sakura-200'}`} />
                <div className={`w-14 h-14 bg-white rounded-full shadow-md border-4 flex items-center justify-center z-10 ${recording ? 'text-red-500 border-red-100' : 'text-sakura-500 border-sakura-50'}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                        <path d="M8.25 4.5a3.75 3.75 0 117.5 0v8.25a3.75 3.75 0 11-7.5 0V4.5z" />
                        <path d="M6 10.5a.75.75 0 01.75.75v1.5a5.25 5.25 0 1010.5 0v-1.5a.75.75 0 011.5 0v1.5a6.751 6.751 0 01-6 6.709v2.291h3a.75.75 0 010 1.5h-7.5a.75.75 0 010-1.5h3v-2.291a6.751 6.751 0 01-6-6.709v-1.5A.75.75 0 016 10.5z" />
                    </svg>
                </div>
                <span className="absolute top-2 left-2 text-sakura-300 text-sm">✦</span>
                <span className="absolute bottom-4 right-1 text-sakura-300 text-lg opacity-60">✦</span>
            </div>

            {/* ── Right content ───────────────────────────────────────────────── */}
            <div className="flex-1 space-y-4 w-full">

                {/* Title */}
                <div>
                    <h3 className="text-xl font-bold text-slate-800 tracking-tight">
                        {recording
                            ? 'Recording in progress...'
                            : audioURL
                                ? 'Review Your Recording'
                                : 'Start Recording'}
                    </h3>
                    <p className="text-sm text-slate-500 font-medium mt-1">
                        {recording
                            ? 'Speak clearly — click Stop when done.'
                            : audioURL
                                ? 'Listen back and check the transcription below before submitting.'
                                : 'Read the phrase aloud and record your pronunciation.'}
                    </p>
                </div>

                {/* ── LIVE transcription while recording ─────────────────────── */}
                {recording && SpeechRecognition && (
                    <div className="bg-white border-2 border-sakura-200 shadow-lg shadow-sakura-100/30 rounded-[28px] px-8 py-6 min-h-[100px] animate-fadeIn transition-all">
                        <div className="flex items-center justify-between mb-4">
                            <p className="text-[10px] font-black text-sakura-500 uppercase tracking-widest flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse inline-block" />
                                Analyzing Voice...
                            </p>
                            <span className="text-[9px] font-black text-slate-300 uppercase tracking-tighter bg-slate-50 px-2 py-0.5 rounded-full border border-slate-100">Real-time Recognition</span>
                        </div>
                        <div className="space-y-3">
                            <p className="text-2xl sm:text-3xl font-bold text-slate-800 leading-tight transition-all duration-300" lang="ja">
                                {recognitionError ? (
                                    <span className="text-red-400 italic font-medium text-sm">Error: {recognitionError}</span>
                                ) : (
                                    liveText || <span className="text-slate-300 italic font-medium text-lg">Waiting for speech...</span>
                                )}
                            </p>
                            {liveText && (
                                <div className="border-t border-slate-50 pt-3 transition-all duration-300">
                                    <p className="text-sm font-black text-sakura-500 uppercase tracking-[0.1em] leading-none py-1">
                                        {toRomaji(liveText)}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* ── PLAYBACK + transcription after recording stops ──────────── */}
                {audioURL && !recording && (
                    <div className="w-full space-y-4">

                        {/* Audio player */}
                        <div className="bg-sakura-50 border border-sakura-100 rounded-2xl p-4 flex flex-col gap-3">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-sakura-500 flex items-center justify-center text-white shrink-0 shadow">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                                        <path fillRule="evenodd" d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.348c1.295.712 1.295 2.573 0 3.285L7.28 19.991c-1.25.687-2.779-.217-2.779-1.643V5.653z" clipRule="evenodd" />
                                    </svg>
                                </div>
                                <span className="text-sm font-bold text-sakura-700">Your Recording · {formatTime(duration)}</span>
                            </div>
                            <audio
                                src={audioURL}
                                controls
                                controlsList="nodownload"
                                className="w-full h-10 rounded-xl"
                                style={{ accentColor: '#e879a0' }}
                            />
                        </div>

                        {/* ── Transcription panel (styled like teacher dashboard) ── */}
                        <div className="w-full rounded-[20px] border-2 border-sakura-200 bg-white shadow-lg shadow-sakura-100/30 p-6 min-h-[130px] overflow-hidden">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3 flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse inline-block" />
                                Voice Extraction Result
                            </p>

                            {finalText ? (
                                <div className="w-full">
                                    {/* Romaji — big, pink, uppercase, matching PhraseCard exactly */}
                                    <p className="text-3xl sm:text-4xl font-black text-sakura-600 mb-2 tracking-tight leading-tight uppercase break-all whitespace-normal">
                                        {romajiText || (finalText ? "Converting..." : "")}
                                    </p>
                                    {/* Japanese transcription — matching PhraseCard exactly */}
                                    <p className="text-lg sm:text-xl font-bold text-slate-400 tracking-wide break-all" lang="ja">
                                        {finalText}
                                    </p>
                                    <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-4 pt-4 border-t border-slate-100 leading-relaxed">
                                        This is what we heard — does it match what you said?
                                    </p>
                                </div>
                            ) : (
                                <div className="flex items-center gap-3 py-2">
                                    {/* No STT support or nothing captured */}
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-slate-300 shrink-0">
                                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z" clipRule="evenodd" />
                                    </svg>
                                    <p className="text-sm text-slate-400 font-medium italic">
                                        {SpeechRecognition
                                            ? 'No speech detected. Try speaking more clearly.'
                                            : 'Live transcription not supported in this browser. Your audio was still recorded.'}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* ── Retake controls ─────────────────────────────────── */}
                        <div className="flex items-center justify-between flex-wrap gap-3">
                            {canRetake ? (
                                <button
                                    type="button"
                                    onClick={retake}
                                    className="flex items-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-sm transition-all border border-slate-200 active:scale-95"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                        <path fillRule="evenodd" d="M15.312 11.424a5.5 5.5 0 01-9.201 2.466l-.312-.311h2.433a.75.75 0 000-1.5H3.989a.75.75 0 00-.75.75v4.242a.75.75 0 001.5 0v-2.43l.31.31a7 7 0 0011.712-3.138.75.75 0 00-1.449-.389zm1.23-3.723a.75.75 0 00.219-.53V2.929a.75.75 0 00-1.5 0V5.36l-.31-.31A7 7 0 003.239 8.188a.75.75 0 101.448.389A5.5 5.5 0 0113.89 6.11l.311.31h-2.432a.75.75 0 000 1.5h4.243a.75.75 0 00.53-.219z" clipRule="evenodd" />
                                    </svg>
                                    Retake Recording
                                </button>
                            ) : (
                                <div className="flex items-center gap-2 text-sm text-amber-600 font-bold bg-amber-50 border border-amber-100 px-4 py-2 rounded-xl">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                        <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                                    </svg>
                                    No retakes left — please submit your recording.
                                </div>
                            )}

                            {/* Attempt dots */}
                            <div className="flex items-center gap-1.5">
                                {Array.from({ length: MAX_RETAKES }).map((_, i) => (
                                    <div
                                        key={i}
                                        className={`w-2.5 h-2.5 rounded-full transition-colors ${i < attemptCount ? 'bg-sakura-400' : 'bg-slate-200'}`}
                                        title={i < attemptCount ? 'Attempt used' : 'Available'}
                                    />
                                ))}
                                <span className="text-xs text-slate-400 font-bold ml-1">
                                    {retakesLeft} retake{retakesLeft !== 1 ? 's' : ''} left
                                </span>
                            </div>
                        </div>
                    </div>
                )}

                {/* ── RECORD BUTTON (before first recording or after retake) ── */}
                {!audioURL && (
                    <div className="flex flex-col gap-4">
                        {attemptCount >= MAX_RETAKES && !disabled && (
                            <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm font-bold border border-red-100 animate-fadeIn">
                                You have exhausted all your attempts for this email. You cannot restart or retake the test.
                            </div>
                        )}
                        <div className="flex items-center gap-4 flex-wrap">
                        <button
                            type="button"
                            onClick={toggleRecording}
                            disabled={disabled || attemptCount >= MAX_RETAKES}
                            title={disabled ? "Please complete 'Personal Info' step first" : (attemptCount >= MAX_RETAKES ? "No retakes left" : "")}
                            className={`flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm text-white shadow-lg transition-all active:scale-95 ${
                                (disabled || attemptCount >= MAX_RETAKES)
                                    ? 'bg-slate-300 shadow-none cursor-not-allowed opacity-70 w-48'
                                    : recording
                                        ? 'bg-slate-800 shadow-slate-300 hover:bg-slate-700 w-40'
                                        : 'bg-gradient-to-r from-sakura-400 to-sakura-500 shadow-sakura-200/50 hover:from-sakura-500 hover:to-sakura-600 w-48'
                            }`}
                        >
                            {recording ? (
                                <>
                                    <div className="w-3 h-3 bg-red-500 rounded-sm animate-pulse" /> Stop
                                    <span className="ml-2 font-mono">{formatTime(duration)}</span>
                                </>
                            ) : (
                                <>
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                                        <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zM12.75 6a.75.75 0 00-1.5 0v6c0 .414.336.75.75.75h4.5a.75.75 0 000-1.5h-3.75V6z" clipRule="evenodd" />
                                    </svg>
                                    {hasRecorded ? 'Record Again' : 'Start Recording'}
                                </>
                            )}
                        </button>

                        {/* Animated wave decoration */}
                        {!recording && (
                            <div className="flex items-center gap-[2px] h-8 opacity-40 mix-blend-multiply">
                                <div className="w-0.5 h-2 bg-sakura-300 rounded-t-sm" />
                                <div className="w-0.5 h-4 bg-sakura-300 rounded-t-sm" />
                                <div className="w-0.5 h-3 bg-sakura-300 rounded-t-sm" />
                                <div className="w-0.5 h-6 bg-sakura-300 rounded-t-sm" />
                                <div className="w-0.5 h-5 bg-sakura-300 rounded-t-sm" />
                                <div className="w-0.5 h-7 bg-sakura-400 rounded-t-sm" />
                                <div className="w-0.5 h-4 bg-sakura-400 rounded-t-sm" />
                                <div className="w-0.5 h-8 bg-sakura-400 rounded-t-sm" />
                            </div>
                        )}

                        {/* Retake dots (visible whenever user has recorded at least once) */}
                        {(attemptCount > 0) && (
                            <div className="flex items-center gap-1.5 ml-auto">
                                {Array.from({ length: MAX_RETAKES }).map((_, i) => (
                                    <div key={i} className={`w-2.5 h-2.5 rounded-full ${i < attemptCount ? 'bg-sakura-400' : 'bg-slate-200'}`} />
                                ))}
                                <span className="text-xs text-slate-400 font-bold ml-1">{retakesLeft} left</span>
                            </div>
                        )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

function getSupportedMimeType() {
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']
    return types.find((t) => MediaRecorder.isTypeSupported(t)) || ''
}
