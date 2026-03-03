import { useState, useRef, useEffect } from 'react'

/**
 * AudioRecorder
 *
 * Props:
 *   onRecordingReady(blob: Blob) – called when the user stops recording
 */
export default function AudioRecorder({ onRecordingReady }) {
    const [permission, setPermission] = useState(null)   // null | 'granted' | 'denied'
    const [recording, setRecording] = useState(false)
    const [audioURL, setAudioURL] = useState(null)
    const [duration, setDuration] = useState(0)
    const [error, setError] = useState('')

    const mediaRecorderRef = useRef(null)
    const chunksRef = useRef([])
    const timerRef = useRef(null)
    const streamRef = useRef(null)

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            clearInterval(timerRef.current)
            streamRef.current?.getTracks().forEach((t) => t.stop())
        }
    }, [])

    const requestMic = async () => {
        setError('')
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            streamRef.current = stream
            setPermission('granted')
        } catch {
            setPermission('denied')
            setError('Microphone access denied. Please allow microphone access in your browser settings.')
        }
    }

    const startRecording = () => {
        if (!streamRef.current) return
        chunksRef.current = []
        setAudioURL(null)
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
        }

        mediaRecorder.start(100) // collect data every 100 ms
        setRecording(true)

        // tick timer
        timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000)
    }

    const stopRecording = () => {
        mediaRecorderRef.current?.stop()
        clearInterval(timerRef.current)
        setRecording(false)
    }

    const retake = () => {
        setAudioURL(null)
        setDuration(0)
        onRecordingReady(null)
    }

    const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

    // ── UI ──────────────────────────────────────────────────────────────────────

    if (permission === 'denied') {
        return (
            <div className="glass p-5 text-center text-red-400 animate-fadeIn">
                <p className="text-lg font-semibold">🎙️ Microphone blocked</p>
                <p className="text-sm mt-1 text-white/60">{error}</p>
            </div>
        )
    }

    if (permission === null) {
        return (
            <div className="glass p-6 text-center animate-fadeIn">
                <div className="text-4xl mb-3">🎙️</div>
                <p className="text-white/70 mb-4 text-sm">Grant microphone access to start recording your pronunciation.</p>
                <button id="btn-allow-mic" className="btn-primary" onClick={requestMic}>
                    Allow Microphone
                </button>
                {error && <p className="mt-3 text-red-400 text-sm">{error}</p>}
            </div>
        )
    }

    return (
        <div className="glass p-6 space-y-5 animate-fadeIn">
            {/* Timer + indicator */}
            <div className="flex items-center justify-center gap-4">
                {recording ? (
                    <>
                        <span className="w-4 h-4 rounded-full bg-red-500 animate-pulse-ring" />
                        <span className="text-2xl font-mono font-bold text-red-400">{formatTime(duration)}</span>
                        <span className="text-sm text-white/50">Recording…</span>
                    </>
                ) : (
                    <span className="text-white/50 text-sm">
                        {audioURL ? `Recorded – ${formatTime(duration)}` : 'Ready to record'}
                    </span>
                )}
            </div>

            {/* Controls */}
            <div className="flex flex-wrap gap-3 justify-center">
                {!recording && !audioURL && (
                    <button id="btn-start-recording" className="btn-primary" onClick={startRecording}>
                        ● Start Recording
                    </button>
                )}
                {recording && (
                    <button id="btn-stop-recording" className="btn-secondary border-red-500/50 text-red-400" onClick={stopRecording}>
                        ■ Stop
                    </button>
                )}
                {audioURL && !recording && (
                    <button id="btn-retake" className="btn-secondary" onClick={retake}>
                        ↺ Retake
                    </button>
                )}
            </div>

            {/* Playback */}
            {audioURL && (
                <div className="mt-2">
                    <p className="label text-center mb-2">Preview your recording</p>
                    <audio
                        id="audio-preview"
                        src={audioURL}
                        controls
                        className="w-full rounded-xl"
                        style={{ accentColor: '#ff3d6e' }}
                    />
                </div>
            )}
        </div>
    )
}

// ── Helper ──────────────────────────────────────────────────────────────────
function getSupportedMimeType() {
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']
    return types.find((t) => MediaRecorder.isTypeSupported(t)) || ''
}
