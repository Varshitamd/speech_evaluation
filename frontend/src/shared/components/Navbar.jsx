import React from 'react'

export default function Navbar({ teacherName, teacherEmail, onLogout }) {
    return (
        <header className="px-8 py-5 bg-white border-b-2 border-slate-200 sticky top-0 z-40 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-sakura-50 rounded-xl flex items-center justify-center text-xl border-2 border-sakura-100">🌸</div>
                <div>
                    <h1 className="text-xl font-black tracking-tight text-slate-900">Sakura Speak</h1>
                    <p className="text-[10px] text-slate-600 uppercase tracking-widest font-black">Administrator Console</p>
                </div>
            </div>
            
            <div className="flex items-center gap-6">
                <div className="flex items-center gap-3 px-4 py-2 bg-slate-100 rounded-xl border border-slate-200">
                    <div className="text-right">
                        <p className="text-sm font-black text-slate-900">{teacherName || 'Sensei'}</p>
                        <p className="text-[10px] text-slate-600 font-bold">{teacherEmail}</p>
                    </div>
                    <div className="w-9 h-9 rounded-lg bg-white border-2 border-slate-300 flex items-center justify-center text-sm shadow-sm">👤</div>
                </div>
                {onLogout && (
                    <button onClick={onLogout} className="text-xs font-black text-slate-600 hover:text-red-600 transition-colors uppercase tracking-widest underline decoration-2 underline-offset-4">Logout</button>
                )}
            </div>
        </header>
    )
}
