import React from 'react'

export default function ScoreCard({ label, value, color, bgColor, icon }) {
    return (
        <div className={`${bgColor} p-8 rounded-[36px] border-2 border-slate-200/50 flex flex-col justify-between hover:scale-[1.02] transition-all cursor-default shadow-sm`}>
            <div className="flex justify-between items-center mb-8">
                <span className="text-2xl">{icon}</span>
                <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">{label}</span>
            </div>
            <span className={`text-4xl font-black ${color} tracking-tight`}>{value || 0}%</span>
        </div>
    )
}
