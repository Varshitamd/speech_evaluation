import React from 'react'

export default function StudentForm({ name, setName, email, setEmail }) {
    return (
        <div className="bg-white p-8 rounded-[32px] shadow-[0_4px_24px_-8px_rgba(0,0,0,0.06)] border border-slate-100 animate-fadeIn relative">
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                    <span className="text-sakura-600 font-bold bg-sakura-50 px-2.5 py-1 rounded-md text-sm">01</span>
                    <h2 className="text-sm font-extrabold uppercase tracking-widest text-slate-800">Personal Identification</h2>
                </div>
            </div>

            <div className="space-y-6">
                <div>
                    <label htmlFor="name" className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 mb-2.5 block">Full Name</label>
                    <input
                        id="name"
                        type="text"
                        className="w-full bg-slate-50/80 border-2 border-slate-200/60 rounded-xl py-3.5 px-4 text-[15px] text-slate-900 focus:outline-none focus:ring-0 focus:border-sakura-400 focus:bg-white transition-all placeholder:text-slate-400 font-bold"
                        placeholder="e.g. Tanaka Kenji"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />
                </div>
                <div>
                    <label htmlFor="email" className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 mb-2.5 block">Email Address</label>
                    <input
                        id="email"
                        type="email"
                        className="w-full bg-slate-50/80 border-2 border-slate-200/60 rounded-xl py-3.5 px-4 text-[15px] text-slate-900 focus:outline-none focus:ring-0 focus:border-sakura-400 focus:bg-white transition-all placeholder:text-slate-400 font-bold"
                        placeholder="kenji@university.jp"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>
            </div>
        </div>
    )
}
