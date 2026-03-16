import React from 'react'

export default function ProgressBar({ val, color }) {
    return (
        <div className="w-full">
            <div className="flex justify-between items-center mb-1">
                <span className={`text-[10px] font-black ${color.replace('text-', 'text-slate-900 ')}`}>{val}%</span>
            </div>
            <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                <div 
                    className={`h-full rounded-full transition-all duration-1000 ${color.replace('text-', 'bg-')}`} 
                    style={{ width: `${val}%` }} 
                />
            </div>
        </div>
    )
}

export function EvaluationTable({ 
    filtered, 
    loading, 
    API_BASE, 
    handleDownloadReport, 
    setSelectedSub 
}) {
    return (
        <div className="bg-white rounded-[32px] border-2 border-slate-200 overflow-hidden shadow-2xl shadow-slate-200/60">
            <table className="w-full text-left border-collapse">
                <thead>
                    <tr className="bg-slate-50 border-b-2 border-slate-200">
                        <th className="px-8 py-6 text-[11px] font-black text-slate-900 uppercase tracking-[0.2em] w-[15%]">Student</th>
                        <th className="px-8 py-6 text-[11px] font-black text-slate-900 uppercase tracking-[0.2em] w-[25%]">Phrase Data</th>
                        <th className="px-8 py-6 text-[11px] font-black text-slate-900 uppercase tracking-[0.2em] w-[10%]">Accuracy</th>
                        <th className="px-8 py-6 text-[11px] font-black text-slate-900 uppercase tracking-[0.2em] w-[10%]">Fluency</th>
                        <th className="px-8 py-6 text-[11px] font-black text-slate-900 uppercase tracking-[0.2em] w-[15%] text-center">Audio</th>
                        <th className="px-8 py-6 text-[11px] font-black text-slate-900 uppercase tracking-[0.2em] w-[10%] text-center">Report</th>
                        <th className="px-8 py-6 text-[11px] font-black text-slate-900 uppercase tracking-[0.2em] w-[15%] text-right">Action</th>
                    </tr>
                </thead>
                <tbody className="divide-y-2 divide-slate-100">
                    {loading ? (
                        [1, 2, 3].map(i => (
                            <tr key={i} className="animate-pulse">
                                <td colSpan="7" className="px-8 py-10"><div className="h-6 bg-slate-100 rounded-lg w-full" /></td>
                            </tr>
                        ))
                    ) : filtered.length === 0 ? (
                        <tr>
                            <td colSpan="7" className="px-8 py-32 text-center text-slate-300">
                                <div className="text-6xl mb-6 grayscale opacity-30">📁</div>
                                <p className="text-lg font-black uppercase tracking-widest text-slate-400">Database Empty</p>
                            </td>
                        </tr>
                    ) : filtered.map((sub, idx) => (
                        <tr key={sub.id} className="group hover:bg-sakura-50/30 transition-colors animate-fadeIn" style={{ animationDelay: `${idx * 0.03}s` }}>
                            <td className="px-8 py-8">
                                <h4 className="font-black text-slate-900 text-base group-hover:text-sakura-600 transition-colors uppercase tracking-tight">{sub.student_name}</h4>
                                <p className="text-[11px] text-slate-600 mt-1 font-bold underline decoration-slate-200 underline-offset-2">{sub.student_email}</p>
                            </td>
                            <td className="px-8 py-8">
                                <div className="space-y-0.5">
                                    <p className="text-sm text-sakura-600 font-black italic uppercase tracking-wider">{sub.romaji_ref || '...'}</p>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight" lang="ja">{sub.japanese_text}</p>
                                </div>
                            </td>
                            <td className="px-8 py-8">
                                <div className="max-w-[110px]">
                                    <ProgressBar val={sub.word_accuracy || 0} color="text-teal-600" />
                                </div>
                            </td>
                            <td className="px-8 py-8">
                                <div className="max-w-[110px]">
                                    <ProgressBar val={sub.fluency_score || 0} color="text-sky-600" />
                                </div>
                            </td>
                            <td className="px-8 py-8 text-center">
                                <div className="inline-flex items-center gap-3 bg-white px-5 py-2.5 rounded-2xl border-2 border-slate-200 group-hover:border-sakura-300 shadow-sm transition-all">
                                    <audio 
                                        src={sub.audio_url?.startsWith('http') ? sub.audio_url : `${API_BASE}${sub.audio_url}`} 
                                        className="w-28 h-7 opacity-40 group-hover:opacity-100 transition-opacity" 
                                        controls 
                                    />
                                </div>
                            </td>
                            <td className="px-8 py-8 text-center">
                                <button 
                                    onClick={() => handleDownloadReport(sub)}
                                    className="px-4 py-3 border-2 border-slate-200 bg-white hover:bg-slate-50 hover:border-sakura-300 rounded-xl text-lg flex items-center justify-center transition-all shadow-sm active:scale-95 mx-auto"
                                    title="Download PDF"
                                >
                                    📥
                                </button>
                            </td>
                            <td className="px-8 py-8 text-right">
                                <button 
                                    onClick={() => setSelectedSub(sub)}
                                    className="px-6 py-3.5 bg-slate-900 hover:bg-sakura-600 text-white rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] shadow-xl hover:shadow-sakura-200 transition-all hover:scale-[1.05] active:scale-95 whitespace-nowrap"
                                >
                                    View
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}
