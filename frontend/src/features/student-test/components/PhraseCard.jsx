import React from 'react'

export default function PhraseCard({ phrase, loading, error }) {
    if (loading) {
        return (
            <div className="bg-white p-8 rounded-[32px] shadow-[0_4px_24px_-8px_rgba(0,0,0,0.06)] border border-slate-100 animate-fadeIn">
                 <div className="space-y-4 animate-pulse py-4 text-center">
                    <div className="h-10 bg-slate-100 rounded-xl w-3/4 mx-auto" />
                    <div className="h-4 bg-slate-100 rounded-md w-1/2 mx-auto" />
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="bg-white p-8 rounded-[32px] shadow-[0_4px_24px_-8px_rgba(0,0,0,0.06)] border border-slate-100 animate-fadeIn">
                <div className="py-8 text-red-500 font-bold text-sm text-center">⚠️ {error}</div>
            </div>
        )
    }

    return (
        <div className="bg-white p-8 rounded-[32px] shadow-[0_4px_24px_-8px_rgba(0,0,0,0.06)] border border-slate-100 animate-fadeIn">
            <div className="flex items-center gap-3 mb-8">
                <span className="text-sakura-600 font-bold bg-sakura-50 px-2.5 py-1 rounded-md text-sm">02</span>
                <h2 className="text-sm font-extrabold uppercase tracking-widest text-slate-800">Phrase Reading</h2>
            </div>

            <div className="space-y-4">
                <div className="relative border-[1.5px] border-sakura-100 rounded-2xl p-6 bg-white shadow-sm min-h-[130px] flex flex-col sm:flex-row gap-6 justify-between items-start sm:items-center">
                    <div className="flex flex-col flex-1 justify-center w-full sm:py-2">
                        <p className="text-3xl sm:text-4xl font-black text-sakura-600 tracking-tight uppercase break-words leading-tight mb-3">
                            {phrase.romaji}
                        </p>
                        <p className="text-lg sm:text-xl font-bold text-slate-500 tracking-wide" lang="ja">
                            {phrase.japanese_text}
                        </p>
                    </div>
                    
                    <div className="flex self-end sm:self-auto items-center gap-2 opacity-80 pointer-events-none shrink-0">
                        <div className="flex items-end gap-[2px] h-8">
                            <div className="w-0.5 h-2 bg-sakura-200 rounded-t-sm"></div>
                            <div className="w-0.5 h-4 bg-sakura-200 rounded-t-sm"></div>
                            <div className="w-0.5 h-3 bg-sakura-200 rounded-t-sm"></div>
                            <div className="w-0.5 h-6 bg-sakura-200 rounded-t-sm"></div>
                            <div className="w-0.5 h-5 bg-sakura-200 rounded-t-sm"></div>
                            <div className="w-0.5 h-7 bg-sakura-300 rounded-t-sm"></div>
                            <div className="w-0.5 h-4 bg-sakura-300 rounded-t-sm"></div>
                            <div className="w-0.5 h-8 bg-sakura-300 rounded-t-sm"></div>
                            <div className="w-0.5 h-5 bg-sakura-300 rounded-t-sm"></div>
                            <div className="w-0.5 h-3 bg-sakura-200 rounded-t-sm"></div>
                        </div>
                        <div className="w-12 h-12 rounded-full bg-white border-2 border-sakura-100 flex items-center justify-center text-sakura-500 shadow-md">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                                <path d="M8.25 4.5a3.75 3.75 0 117.5 0v8.25a3.75 3.75 0 11-7.5 0V4.5z" />
                                <path d="M6 10.5a.75.75 0 01.75.75v1.5a5.25 5.25 0 1010.5 0v-1.5a.75.75 0 011.5 0v1.5a6.751 6.751 0 01-6 6.709v2.291h3a.75.75 0 010 1.5h-7.5a.75.75 0 010-1.5h3v-2.291a6.751 6.751 0 01-6-6.709v-1.5A.75.75 0 016 10.5z" />
                            </svg>
                        </div>
                    </div>
                </div>
                <p className="text-[13px] text-slate-500 font-bold pl-2 mt-2">
                    Meaning: {phrase.english_meaning}
                </p>
            </div>
        </div>
    )
}
