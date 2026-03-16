import { useState, useEffect } from 'react'
import AudioRecorder from './components/AudioRecorder'
import StudentForm from './components/StudentForm'
import PhraseCard from './components/PhraseCard'
import { fetchPhrase, submitRecording } from './api/submitRecording'

export default function TestPage() {
    const [phrase, setPhrase] = useState(null)
    const [loadingPhrase, setLoading] = useState(true)
    const [phraseError, setPhraseErr] = useState('')

    // Form state
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')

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

        if (!phrase) {
            setSubmitErr('The phrase has not loaded yet.')
            return
        }
        if (!audioBlob) {
            setSubmitErr('Please record your voice first.')
            return
        }
        
        const cleanName = name.trim()
        const cleanEmail = email.trim()

        if (!cleanName || !cleanEmail) {
            setSubmitErr('Name and email are required.')
            return
        }

        const formData = new FormData()
        formData.append('student_name', cleanName)
        formData.append('student_email', cleanEmail)
        formData.append('student_phone', '')
        formData.append('phrase_id', phrase.id)
        formData.append('audio', new File([audioBlob], 'recording.wav', { type: 'audio/wav' }))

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

    if (success) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#fafafc] px-4">
                <div className="bg-white p-12 max-w-lg w-full text-center rounded-[32px] shadow-[0_10px_40px_-15px_rgba(0,0,0,0.05)] border border-slate-100 animate-fadeIn text-slate-800">
                    <div className="text-7xl mb-6">🌸</div>
                    <h1 className="text-3xl font-extrabold text-slate-800 mb-4 tracking-tight">Well Done!</h1>
                    <p className="text-slate-600 mb-8 font-medium">
                        Thank you, <span className="text-sakura-500 font-bold">{name}</span>.<br/>
                        Your voice data has been submitted successfully.
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-[#fafafc] text-slate-800 font-sans selection:bg-sakura-100 py-12 px-4 sm:px-6">
            <div className="max-w-2xl mx-auto space-y-10">
                {/* Header */}
                <div className="text-center animate-fadeIn flex flex-col items-center">
                    <div className="w-14 h-14 bg-white rounded-[14px] flex items-center justify-center text-3xl shadow-[0_4px_10px_rgba(0,0,0,0.02)] border border-slate-100 mb-4">
                        <span className="text-sakura-500">⛩️</span>
                    </div>
                    <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Sakura Speak</h1>
                    <p className="text-slate-400 mt-1 text-[11px] font-bold uppercase tracking-[0.15em]">Japanese Proficiency Test</p>
                </div>

                {/* Progress Stepper */}
                <div className="w-full max-w-lg mx-auto py-2">
                    <div className="flex items-center justify-between relative">
                        <div className="absolute left-0 top-3 w-full h-[2px] bg-slate-200 -z-10"></div>
                        <div className="absolute left-0 top-3 w-[15%] h-[2px] bg-sakura-500 -z-10"></div>
                        
                        <div className="flex flex-col items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-sakura-500 text-white flex items-center justify-center text-sm font-bold leading-none shadow-md">1</div>
                            <span className="text-[11px] font-extrabold text-sakura-600">Personal Info</span>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center text-sm font-bold text-slate-500 leading-none">2</div>
                            <span className="text-[11px] font-bold text-slate-500">Phrase Reading</span>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center text-sm font-bold text-slate-500 leading-none">3</div>
                            <span className="text-[11px] font-bold text-slate-500">Record Voice</span>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center text-sm font-bold text-slate-500 leading-none">4</div>
                            <span className="text-[11px] font-bold text-slate-500">Submit</span>
                        </div>
                    </div>
                </div>

                {submitError && (
                    <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm font-bold border border-red-100 text-center animate-fadeIn">
                        {submitError}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-8 pb-12">
                    <StudentForm 
                        name={name} setName={setName} 
                        email={email} setEmail={setEmail} 
                    />

                    <PhraseCard 
                        phrase={phrase} 
                        loading={loadingPhrase} 
                        error={phraseError} 
                    />

                    <div className="bg-white p-8 rounded-[32px] shadow-[0_4px_24px_-8px_rgba(0,0,0,0.06)] border border-slate-100 animate-fadeIn" style={{ animationDelay: '0.10s' }}>
                        <div className="flex items-center gap-3 mb-8">
                            <span className="text-sakura-600 font-bold bg-sakura-50 px-2.5 py-1 rounded-md text-sm">03</span>
                            <h2 className="text-sm font-extrabold uppercase tracking-widest text-slate-800">Record Your Pronunciation</h2>
                        </div>
                        <AudioRecorder onRecordingReady={setAudioBlob} audioBlob={audioBlob} />
                    </div>

                    <div className="flex justify-center pt-4">
                        <button
                            type="submit"
                            disabled={submitting || !audioBlob || loadingPhrase}
                            className="bg-slate-900 text-white px-10 py-4 rounded-full text-[15px] font-extrabold uppercase tracking-widest hover:bg-slate-800 transition-colors shadow-[0_8px_24px_-8px_rgba(15,23,42,0.4)] disabled:opacity-50 disabled:cursor-not-allowed w-full md:w-auto md:min-w-[280px]"
                        >
                            {submitting ? 'Submitting...' : 'Submit Recording'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
