import React from 'react'

export default function AudioPlayer({ src, className = "" }) {
    return (
        <div className={`inline-flex items-center gap-3 bg-white px-5 py-2.5 rounded-2xl border-2 border-slate-200 shadow-sm transition-all ${className}`}>
            <audio src={src} className="w-28 h-7 opacity-70 hover:opacity-100 transition-opacity" controls />
        </div>
    )
}
