import React from 'react'

export default function StudentForm({ register, errors }) {
    return (
        <div className="bg-white p-8 rounded-[32px] shadow-[0_4px_24px_-8px_rgba(0,0,0,0.06)] border border-slate-100 animate-fadeIn relative">
            <div className="flex items-center gap-3 mb-8">
                <span className="text-sakura-600 font-bold bg-sakura-50 px-2.5 py-1 rounded-md text-sm">01</span>
                <h2 className="text-sm font-extrabold uppercase tracking-widest text-slate-800">Personal Info</h2>
            </div>

            <div className="space-y-6">
                <div>
                    <label htmlFor="name" className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 mb-2.5 block">Full Name</label>
                    <input
                        id="name"
                        type="text"
                        maxLength={101} // allow typing up to 101 to trigger the >100 error gracefully, or just 100 if we want to block typing
                        className={`w-full bg-slate-50/80 border-2 ${errors.name ? 'border-red-400 focus:border-red-500' : 'border-slate-200/60 focus:border-sakura-400'} rounded-xl py-3.5 px-4 text-[15px] text-slate-900 focus:outline-none focus:ring-0 focus:bg-white transition-all placeholder:text-slate-400 font-bold`}
                        placeholder="e.g. Tanaka Kenji"
                        {...register("name", { 
                            required: "Full name is required",
                            maxLength: { value: 100, message: "Full name must not exceed 100 characters" },
                            pattern: { 
                                value: /^[A-Za-z]+(?: [A-Za-z]+)*$/, 
                                message: "Only letters allowed, with single spaces between words (no leading/trailing spaces, no numbers/special chars)" 
                            }
                        })}
                    />
                    {errors.name && <p className="text-red-500 text-xs font-bold mt-2">{errors.name.message}</p>}
                </div>
                <div>
                    <label htmlFor="email" className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 mb-2.5 block">Email Address</label>
                    <input
                        id="email"
                        type="email"
                        className={`w-full bg-slate-50/80 border-2 ${errors.email ? 'border-red-400 focus:border-red-500' : 'border-slate-200/60 focus:border-sakura-400'} rounded-xl py-3.5 px-4 text-[15px] text-slate-900 focus:outline-none focus:ring-0 focus:bg-white transition-all placeholder:text-slate-400 font-bold`}
                        placeholder="kenji@university.com"
                        {...register("email", { 
                            required: "Email address is required",
                            pattern: { 
                                value: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.com$/, 
                                message: "Please enter a valid email address ending in .com (e.g., name@example.com)" 
                            }
                        })}
                    />
                    {errors.email && <p className="text-red-500 text-xs font-bold mt-2">{errors.email.message}</p>}
                </div>
            </div>
        </div>
    )
}
