import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchSubmissions, evaluateSubmission, fetchTeacherProfile } from './api/fetchEvaluations'
import { EvaluationTable } from './components/EvaluationTable'
import ScoreCard from './components/ScoreCard'
import Navbar from '../../shared/components/Navbar'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export default function TeacherDashboard() {
    const navigate = useNavigate()

    const [submissions, setSubmissions] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [selectedSub, setSelectedSub] = useState(null)
    const [teacher, setTeacher] = useState({ name: 'Sensei', email: '' })

    // Per-row evaluation state
    const [evalState, setEvalState] = useState({})
    const [search, setSearch] = useState('')

    const load = () => {
        setLoading(true)
        setError('')
        
        // Load submissions
        fetchSubmissions()
            .then((res) => {
                setSubmissions(res.data.submissions || [])
            })
            .catch((err) => {
                if (err?.response?.status === 401) {
                    localStorage.removeItem('token')
                    navigate('/teacher/login')
                } else {
                    setError('Failed to load submissions.')
                }
            })
            .finally(() => setLoading(false))

        // Load profile
        fetchTeacherProfile()
            .then(res => {
                if (res.data) setTeacher(res.data)
            })
            .catch(() => {})
    }

    useEffect(() => { load() }, [])

    const handleLogout = () => {
        localStorage.removeItem('token')
        navigate('/teacher/login')
    }

    const getEval = (id) => evalState[id] || { score: '', feedback: '' }
    const setEval = (id, patch) =>
        setEvalState((prev) => ({ ...prev, [id]: { ...getEval(id), ...patch } }))

    useEffect(() => {
        submissions.forEach((s) => {
            if (s.score !== null && s.score !== undefined) {
                setEvalState((prev) => {
                    const current = prev[s.id] || {}
                    return {
                        ...prev,
                        [s.id]: { 
                            score: String(s.score), 
                            feedback: s.feedback || '', 
                            saving: false, 
                            saved: current.saved ?? true, // If it's from DB, it's saved unless we just changed it
                            error: '' 
                        },
                    }
                })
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
            load()
        } catch {
            setEval(id, { saving: false, error: 'Save failed. Try again.' })
        }
    }

    const handleDownloadReport = (sub) => {
        const printWindow = window.open('', '_blank');
        const ev = getEval(sub.id);
        
        printWindow.document.write(`
            <html>
                <head>
                    <title>Evaluation Report - ${sub.student_name}</title>
                    <style>
                        body { font-family: 'Inter', sans-serif; padding: 40px; color: #000; line-height: 1.6; background: #fff; }
                        .report-container { max-width: 800px; margin: auto; }
                        .header { border-bottom: 3px solid #000; padding-bottom: 24px; margin-bottom: 40px; display: flex; justify-content: space-between; align-items: end; }
                        .brand { font-size: 28px; font-weight: 900; color: #ff3d6e; letter-spacing: -0.5px; }
                        .student-info { margin-bottom: 40px; }
                        .student-info h1 { font-size: 36px; font-weight: 900; margin: 0; color: #000; text-transform: uppercase; }
                        .student-info p { margin: 4px 0; color: #444; font-weight: 700; font-size: 14px; }
                        .section-title { font-size: 12px; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; color: #000; margin-bottom: 16px; border-left: 6px solid #ff3d6e; padding-left: 12px; }
                        .phrase-box { background: #f1f5f9; border: 2px solid #e2e8f0; padding: 32px; border-radius: 24px; margin-bottom: 32px; }
                        .jp-text { font-size: 14px; font-weight: 700; color: #64748b; margin-bottom: 4px; text-transform: uppercase; }
                        .ro-text { font-size: 32px; font-weight: 900; color: #ff3d6e; font-style: italic; margin-bottom: 12px; line-height: 1.1; }
                        .en-text { font-size: 15px; font-weight: 700; color: #94a3b8; }
                        .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 40px; }
                        .stat-card { border: 2px solid #e2e8f0; padding: 24px; border-radius: 20px; text-align: center; }
                        .stat-val { font-size: 36px; font-weight: 900; color: #000; }
                        .stat-lbl { font-size: 11px; font-weight: 900; color: #64748b; text-transform: uppercase; margin-top: 4px; }
                        .teacher-box { background: #000; color: #fff; padding: 40px; border-radius: 32px; margin-top: 40px; }
                        .result-val { font-size: 54px; font-weight: 900; color: #ff3d6e; margin: 8px 0; }
                        .feedback-text { border-top: 1px solid #333; padding-top: 20px; margin-top: 20px; font-size: 16px; color: #eee; font-weight: 500; }
                        .footer { margin-top: 60px; font-size: 12px; color: #666; text-align: center; border-top: 1px solid #ddd; padding-top: 24px; font-weight: bold; }
                    </style>
                </head>
                <body>
                    <div class="report-container">
                        <div class="header">
                            <div class="brand">🌸 Sakura Speak AI</div>
                            <div style="text-align: right; color: #000; font-size: 13px; font-weight: 900;">OFFICIAL PERFORMANCE RECORD<br>${new Date().toLocaleDateString()}</div>
                        </div>

                        <div class="student-info">
                            <h1>${sub.student_name}</h1>
                            <p>${sub.student_email} ${sub.student_phone ? `• ${sub.student_phone}` : ''}</p>
                        </div>

                        <div class="section-title">Linguistic Target</div>
                        <div class="phrase-box">
                            <div class="ro-text">${sub.romaji_ref || '---'}</div>
                            <div class="jp-text" lang="ja">${sub.japanese_text}</div>
                            <div class="en-text">“${sub.english_meaning}”</div>
                        </div>

                        <div class="section-title">Attempt Analysis</div>
                        <div class="phrase-box" style="background: #fff; border-style: dashed; border-color: #cbd5e1;">
                             <div class="section-title" style="border: none; padding: 0; color: #64748b;">Transcription</div>
                             <div class="jp-text" style="font-size: 32px; color: #1e293b;">${sub.transcription || '---'}</div>
                        </div>

                        <div class="stats-grid">
                            <div class="stat-card"><div class="stat-val">${sub.word_accuracy}%</div><div class="stat-lbl">Accuracy</div></div>
                            <div class="stat-card"><div class="stat-val">${sub.fluency_score}%</div><div class="stat-lbl">Fluency</div></div>
                            <div class="stat-card"><div class="stat-val">${sub.final_score}%</div><div class="stat-lbl">Aggregate</div></div>
                        </div>

                        <div class="teacher-box">
                            <div class="stat-lbl" style="color: #666;">Human Evaluation Result</div>
                            <div class="result-val">${ev.score || sub.score || '--'}/10</div>
                            <div class="feedback-text">
                                <div class="stat-lbl" style="margin-bottom: 8px; color: #888;">Sensei's Feedback</div>
                                ${ev.feedback || sub.feedback || 'No further comments provided.'}
                            </div>
                        </div>

                        <div class="footer">
                            AI Confidence: ${sub.confidence}% • Validated by ${teacher.name} (${teacher.email})
                        </div>
                    </div>
                    <script>window.onload = () => { window.print(); window.close(); };</script>
                </body>
            </html>
        `);
        printWindow.document.close();
    }

    const filtered = submissions.filter((s) => {
        const q = search.toLowerCase()
        return !q || s.student_name.toLowerCase().includes(q) || s.student_email.toLowerCase().includes(q) || (s.japanese_text || '').includes(q)
    })

    return (
        <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans selection:bg-sakura-100">
            <Navbar 
                teacherName={teacher.name} 
                teacherEmail={teacher.email} 
                onLogout={handleLogout} 
            />

            <main className="max-w-[1400px] mx-auto px-8 py-10">
                {/* ── Search Bar ────────────────────────────────────────────────── */}
                <div className="flex items-center justify-between mb-10 gap-6">
                    <div className="relative flex-1 max-w-lg group">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-lg group-focus-within:text-sakura-600 transition-colors">🔍</span>
                        <input
                            type="text"
                            placeholder="Find student submissions..."
                            className="w-full bg-white border-2 border-slate-200 rounded-2xl py-4 pl-12 pr-6 text-sm text-slate-900 focus:outline-none focus:ring-8 focus:ring-sakura-500/5 focus:border-sakura-500/40 transition-all placeholder:text-slate-400 font-bold shadow-sm"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <div className="flex gap-4">
                         <div className="bg-white border-2 border-slate-200 px-8 py-4 rounded-2xl flex items-center gap-4 shadow-sm">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Active</span>
                            <span className="text-xl font-black text-slate-900">{submissions.length}</span>
                         </div>
                         <button onClick={load} className="w-14 h-14 flex items-center justify-center bg-white border-2 border-slate-200 rounded-2xl hover:bg-slate-50 transition-all shadow-sm text-xl">↻</button>
                    </div>
                </div>

                {/* ── High Contrast Table ────────────────────────────────────────── */}
                <EvaluationTable 
                    filtered={filtered}
                    loading={loading}
                    API_BASE={API_BASE}
                    handleDownloadReport={handleDownloadReport}
                    setSelectedSub={setSelectedSub}
                />
            </main>

            {/* ── High Contrast Modal ── */}
            {(() => {
                // Find the fresh data for the selected submission in the updated list
                const activeSub = submissions.find(s => s.id === selectedSub?.id) || selectedSub;
                if (!selectedSub) return null;

                return (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-8 animate-fadeIn">
                        <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-md transition-all" onClick={() => setSelectedSub(null)} />
                        <div className="relative z-10 bg-white border-4 border-slate-200 rounded-[48px] shadow-2xl max-w-5xl w-full max-h-[95vh] overflow-hidden flex flex-col">
                            
                            <div className="px-12 py-10 border-b-2 border-slate-100 flex justify-between items-center bg-slate-50">
                                <div>
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">{activeSub.student_name}</h2>
                                    <p className="text-[13px] text-sakura-600 font-black uppercase tracking-widest mt-1">Official Candidate Recording</p>
                                </div>
                                <button onClick={() => setSelectedSub(null)} className="w-14 h-14 rounded-2xl bg-white border-2 border-slate-200 hover:bg-red-50 hover:text-red-500 flex items-center justify-center text-xl text-slate-400 transition-all font-black shadow-sm">✕</button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-12 space-y-12">
                                {/* Audio Playback */}
                                <div className="bg-slate-900 p-8 rounded-[40px] shadow-2xl shadow-slate-200 flex flex-col md:flex-row items-center gap-8">
                                    <div className="flex-1">
                                        <h5 className="text-[11px] font-black text-sakura-400 uppercase tracking-[0.3em] mb-4">Master Recording Review</h5>
                                        <audio 
                                            src={activeSub.audio_url?.startsWith('http') ? activeSub.audio_url : `${API_BASE}${activeSub.audio_url}`} 
                                            className="w-full h-10 invert opacity-80 hover:opacity-100 transition-opacity" 
                                            controls 
                                        />
                                    </div>
                                    <div className="hidden md:block w-px h-16 bg-white/10" />
                                    <div className="text-right">
                                         <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1">Source Index</p>
                                         <p className="text-white font-black text-xs uppercase tracking-tight">{activeSub.audio_url?.startsWith('http') ? 'Cloud Storage (S3)' : 'Local File System'}</p>
                                    </div>
                                </div>

                                {/* Transcription */}
                                <div className="grid grid-cols-2 gap-8">
                                    <section className="space-y-4">
                                        <h5 className="text-[11px] font-black text-slate-900 uppercase tracking-[0.2em]">Target Identification</h5>
                                        <div className="p-6 bg-slate-50 rounded-[28px] border-2 border-slate-200">
                                            <p className="text-3xl font-black text-sakura-600 italic mb-2 tracking-tight uppercase">{activeSub.romaji_ref}</p>
                                            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest" lang="ja">{activeSub.japanese_text}</p>
                                            <div className="mt-5 pt-5 border-t-2 border-slate-200/50">
                                                 <p className="text-[13px] text-slate-500 font-bold italic">“{activeSub.english_meaning}”</p>
                                            </div>
                                        </div>
                                    </section>
                                    <section className="space-y-4">
                                        <h5 className="text-[11px] font-black text-slate-900 uppercase tracking-[0.2em]">Voice Extraction Result</h5>
                                        <div className="p-6 bg-white rounded-[28px] border-2 border-sakura-200 shadow-lg shadow-sakura-100/30">
                                            <p className="text-3xl font-black text-sakura-600 italic mb-2 tracking-tight uppercase">{activeSub.romaji_stu || '---'}</p>
                                            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest" lang="ja">{activeSub.transcription || '---'}</p>
                                            <div className="mt-5 pt-5 border-t-2 border-slate-100 flex items-center gap-2 text-[11px] text-slate-500 font-black uppercase tracking-widest italic">
                                                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                                                Whisper Engine Index: {activeSub.confidence}%
                                            </div>
                                        </div>
                                    </section>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 pt-4">
                                    {/* Scoring Form */}
                                    <div className="space-y-6">
                                        <h5 className="text-[12px] font-black text-slate-900 uppercase tracking-[0.2em]">Sensei's Final Assessment</h5>
                                        
                                        <div className="space-y-6 bg-white border-2 border-slate-200 rounded-[32px] p-8 shadow-sm">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 block mb-1">Score Matrix</label>
                                                    <p className="text-[10px] text-slate-400 font-bold">Standard Scale (0–10)</p>
                                                </div>
                                                <input
                                                    type="number" 
                                                    min="0" 
                                                    max="10"
                                                    className={`w-20 h-16 border-2 rounded-2xl text-center text-2xl font-black outline-none transition-all shadow-inner ${
                                                        getEval(activeSub.id).error 
                                                            ? 'border-red-500 bg-red-50 text-red-900' 
                                                            : 'border-slate-200 bg-slate-50 text-slate-900 focus:border-sakura-400 focus:bg-white'
                                                    }`}
                                                    value={getEval(activeSub.id).score}
                                                    onKeyDown={(e) => {
                                                        // Block 'e', '+', '-' from being typed
                                                        if (['e', 'E', '+', '-'].includes(e.key)) e.preventDefault();
                                                    }}
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        if (val === '') {
                                                            setEval(activeSub.id, { score: '', error: '', saved: false });
                                                            return;
                                                        }
                                                        const num = parseInt(val, 10);
                                                        if (num > 10) {
                                                            setEval(activeSub.id, { score: '10', error: 'Max score is 10', saved: false });
                                                        } else if (num < 0) {
                                                            setEval(activeSub.id, { score: '0', error: 'Min score is 0', saved: false });
                                                        } else {
                                                            setEval(activeSub.id, { score: String(num), error: '', saved: false });
                                                        }
                                                    }}
                                                    onBlur={(e) => {
                                                        const val = e.target.value;
                                                        if (val === '') return;
                                                        const num = Math.min(10, Math.max(0, parseInt(val, 10) || 0));
                                                        setEval(activeSub.id, { score: String(num), error: '', saved: false });
                                                    }}
                                                />
                                            </div>
                                            <div className="space-y-3">
                                                <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 ml-1">Instructional Corrections</label>
                                                <textarea
                                                    rows={3}
                                                    className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl p-5 text-[13px] text-slate-800 focus:outline-none focus:border-sakura-400 focus:bg-white transition-all resize-none font-bold placeholder:text-slate-400"
                                                    placeholder="e.g. Pronunciation of 'ga' needs more nasal resonance..."
                                                    value={getEval(activeSub.id).feedback}
                                                    onChange={(e) => setEval(activeSub.id, { feedback: e.target.value, saved: false })}
                                                />
                                            </div>
                                            {getEval(activeSub.id).error && <p className="text-red-500 text-[11px] font-black text-center uppercase tracking-widest">⚠️ {getEval(activeSub.id).error}</p>}
                                            
                                            <div className="flex gap-4 pt-2">
                                                <button 
                                                    onClick={() => handleSave(activeSub.id)}
                                                    className="flex-1 bg-slate-900 hover:bg-sakura-600 text-white py-4 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] transition-all shadow-md active:scale-95 disabled:opacity-50"
                                                    disabled={getEval(activeSub.id).saving}
                                                >
                                                    {getEval(activeSub.id).saving ? 'Syncing...' : getEval(activeSub.id).saved ? '✓ Finalized' : 'Confirm Evaluation'}
                                                </button>
                                                <button 
                                                    onClick={() => handleDownloadReport(activeSub)}
                                                    className="px-5 bg-white border-2 border-slate-200 hover:bg-slate-50 rounded-2xl text-xl flex items-center justify-center transition-all active:scale-95 shadow-sm"
                                                    title="Download PDF"
                                                >
                                                    📥
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    {/* AI Data */}
                                    <div className="space-y-8">
                                        <h5 className="text-[12px] font-black text-slate-900 uppercase tracking-[0.2em]">Automated AI Intelligence</h5>
                                        <div className="grid grid-cols-2 gap-6">
                                            <ScoreCard label="Word Accuracy" value={activeSub.word_accuracy} color="text-teal-700" bgColor="bg-teal-50" icon="🎯" />
                                            <ScoreCard label="Fluency Metric" value={activeSub.fluency_score} color="text-sky-700" bgColor="bg-sky-50" icon="〰️" />
                                            <ScoreCard label="Phonetic Core" value={activeSub.pronunciation_score} color="text-sakura-700" bgColor="bg-sakura-50" icon="🎤" />
                                            <ScoreCard label="System Trust" value={activeSub.confidence} color="text-slate-700" bgColor="bg-slate-100" icon="🦾" />
                                        </div>
                                        <div className="p-10 bg-white border-4 border-slate-200 rounded-[40px] shadow-inner flex flex-col items-center justify-center text-center">
                                             <p className="text-[12px] font-black text-slate-400 uppercase tracking-widest mb-2">
                                                {activeSub.score !== null && activeSub.score !== undefined ? 'Final Evaluated Score' : 'Final Combined AI Score'}
                                             </p>
                                             <p className="text-7xl font-black text-slate-900 tracking-tighter">
                                                {activeSub.score !== null && activeSub.score !== undefined 
                                                    ? (activeSub.score * 10) 
                                                    : activeSub.final_score}%
                                             </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            })()}
        </div>
    )
}
