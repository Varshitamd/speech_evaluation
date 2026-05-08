import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import AudioRecorder from './components/AudioRecorder'
import StudentForm from './components/StudentForm'
import PhraseCard from './components/PhraseCard'
import { fetchPhrase, submitRecording } from './api/submitRecording'

export default function TestPage() {
    let initialName = ''
    let initialEmail = ''

    if (typeof window !== 'undefined') {
        // Removed the part that automatically clears personal info if attemptCount >= 3, 
        // because we WANT to keep the name and email so they see they are blocked.

        initialName = sessionStorage.getItem('sakura_student_name') || ''
        initialEmail = sessionStorage.getItem('sakura_student_email') || ''
    }

    const [phrase, setPhrase] = useState(null)
    const [loadingPhrase, setLoading] = useState(true)
    const [phraseError, setPhraseErr] = useState('')

    const { register, handleSubmit: rxSubmit, formState: { errors }, watch } = useForm({
        mode: 'onChange',
        defaultValues: {
            name: initialName,
            email: initialEmail
        }
    })
    const studentName = watch('name')
    const studentEmail = watch('email')
    const isFormFilled = !!(studentName?.trim() && studentEmail?.trim() && Object.keys(errors).length === 0)

    // Recording state
    const [audioBlob, setAudioBlob] = useState(null)

    // Submission state
    const [submitting, setSubmitting] = useState(false)
    const [success, setSuccess] = useState(false)
    const [submitError, setSubmitErr] = useState('')

    // Persist personal info to survive refreshes (skip after successful submission)
    useEffect(() => {
        if (success) return
        if (studentName !== undefined) sessionStorage.setItem('sakura_student_name', studentName)
        if (studentEmail !== undefined) sessionStorage.setItem('sakura_student_email', studentEmail)
    }, [studentName, studentEmail, success])

    // Fetch phrase on mount or load from session (survives refresh)
    useEffect(() => {
        const savedPhrase = sessionStorage.getItem('sakura_current_phrase')
        if (savedPhrase) {
            try {
                setPhrase(JSON.parse(savedPhrase))
                setLoading(false)
                return
            } catch (e) {
                sessionStorage.removeItem('sakura_current_phrase')
            }
        }

        fetchPhrase()
            .then((res) => {
                setPhrase(res.data)
                sessionStorage.setItem('sakura_current_phrase', JSON.stringify(res.data))
            })
            .catch(() => setPhraseErr('Could not load the phrase. Make sure the backend is running.'))
            .finally(() => setLoading(false))
    }, [])

    const onSubmit = async (data) => {
        setSubmitErr('')

        if (!phrase) {
            setSubmitErr('The phrase has not loaded yet.')
            return
        }
        if (!audioBlob) {
            setSubmitErr('Please record your voice first.')
            return
        }

        const cleanName = data.name.trim()
        const cleanEmail = data.email.trim()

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
            sessionStorage.removeItem('sakura_attempt_count')
            sessionStorage.removeItem('sakura_student_name')
            sessionStorage.removeItem('sakura_student_email')
            sessionStorage.removeItem('sakura_current_phrase')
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
                        Thank you, <span className="text-sakura-500 font-bold">{studentName}</span>.<br />
                        Your voice data has been submitted successfully.
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-[#fafafc] text-slate-800 font-sans selection:bg-sakura-100 py-12 px-4 sm:px-6 relative">

            {/* ── Full-screen upload overlay ─────────────────────────────── */}
            {submitting && (
                <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm">
                    <div className="flex flex-col items-center gap-5 p-12 rounded-[32px] bg-white shadow-2xl border border-slate-100">
                        <svg className="w-14 h-14 animate-spin text-sakura-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        <div className="text-center">
                            <p className="text-lg font-extrabold text-slate-800 tracking-tight">Uploading your recording…</p>
                            <p className="text-sm text-slate-400 font-medium mt-1">Please wait, do not close this page.</p>
                        </div>
                    </div>
                </div>
            )}
            <div className="max-w-2xl mx-auto space-y-10">
                {/* Header */}
                <div className="text-center animate-fadeIn flex flex-col items-center">
                    <div className="w-14 h-14 bg-white rounded-[14px] flex items-center justify-center text-3xl shadow-[0_4px_10px_rgba(0,0,0,0.02)] border border-slate-100 mb-4">
                        <span className="text-sakura-500">⛩️</span>
                    </div>
                    <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Sakura Speak</h1>
                    <p className="text-slate-400 mt-1 text-[11px] font-extrabold uppercase tracking-[0.15em]">Japanese Proficiency Test</p>
                </div>

                {/* Progress Stepper */}
                <div className="w-full max-w-lg mx-auto py-2">
                    <div className="flex items-center justify-between relative">
                        <div className="absolute left-0 top-4 w-full h-[2px] bg-slate-200 -z-10"></div>
                        <div className="absolute left-0 top-4 w-[15%] h-[2px] bg-sakura-500 -z-10"></div>

                        <div className="flex flex-col items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-sakura-500 text-white flex items-center justify-center text-sm font-bold leading-none shadow-md">1</div>
                            <span className="text-[11px] font-extrabold text-sakura-600">Personal Info</span>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center text-sm font-bold text-slate-500 leading-none">2</div>
                            <span className="text-[11px] font-extrabold text-slate-500">Phrase Reading</span>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center text-sm font-bold text-slate-500 leading-none">3</div>
                            <span className="text-[11px] font-extrabold text-slate-500">Record Voice</span>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center text-sm font-bold text-slate-500 leading-none">4</div>
                            <span className="text-[11px] font-extrabold text-slate-500">Submit</span>
                        </div>
                    </div>
                </div>

                {submitError && (
                    <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm font-bold border border-red-100 text-center animate-fadeIn">
                        {submitError}
                    </div>
                )}

                <form onSubmit={rxSubmit(onSubmit)} className="space-y-8 pb-12">
                    <StudentForm
                        register={register}
                        errors={errors}
                    />

                    <PhraseCard
                        phrase={phrase}
                        loading={loadingPhrase}
                        error={phraseError}
                    />

                    <div className="bg-white p-8 rounded-[32px] shadow-[0_4px_24px_-8px_rgba(0,0,0,0.06)] border border-slate-100 animate-fadeIn" style={{ animationDelay: '0.10s' }}>
                        <div className="flex items-center gap-3 mb-8">
                            <span className="text-sakura-600 font-bold bg-sakura-50 px-2.5 py-1 rounded-md text-sm">03</span>
                            <h2 className="text-sm font-extrabold uppercase tracking-widest text-slate-800">Record Voice</h2>
                        </div>
                        <AudioRecorder
                            key={phrase?.id || 'new'}
                            studentEmail={studentEmail}
                            onRecordingReady={setAudioBlob}
                            audioBlob={audioBlob}
                            disabled={!isFormFilled}
                        />
                    </div>

                    <div className="flex justify-center pt-4">
                        <button
                            type="submit"
                            disabled={submitting || !audioBlob || loadingPhrase}
                            className="relative bg-slate-900 text-white px-10 py-4 rounded-full text-[15px] font-extrabold uppercase tracking-widest hover:bg-slate-800 transition-colors shadow-[0_8px_24px_-8px_rgba(15,23,42,0.4)] disabled:opacity-60 disabled:cursor-not-allowed w-full md:w-auto md:min-w-[280px] flex items-center justify-center gap-3"
                        >
                            {submitting ? (
                                <>
                                    <svg className="w-5 h-5 animate-spin text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                    </svg>
                                    Uploading…
                                </>
                            ) : 'Submit Recording'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
