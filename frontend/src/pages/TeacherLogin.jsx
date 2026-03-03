import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { teacherLogin } from '../services/api'

export default function TeacherLogin() {
    const navigate = useNavigate()
    const [email, setEmail] = useState('')
    const [password, setPass] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const handleLogin = async (e) => {
        e.preventDefault()
        setError('')
        setLoading(true)
        try {
            const res = await teacherLogin(email, password)
            localStorage.setItem('token', res.data.access_token)
            navigate('/teacher/dashboard')
        } catch (err) {
            setError(err?.response?.data?.detail || 'Login failed. Please check your credentials.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-ink-900 flex items-center justify-center px-4 relative">
            {/* Decorative blobs */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-0 left-1/4 w-96 h-96 bg-ink-600/30 rounded-full blur-3xl" />
                <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-sakura-900/30 rounded-full blur-3xl" />
            </div>

            <div className="relative z-10 w-full max-w-md animate-fadeIn">
                {/* Logo */}
                <div className="text-center mb-8">
                    <div className="text-5xl mb-3">🏯</div>
                    <h1 className="text-2xl font-extrabold text-white">Teacher Portal</h1>
                    <p className="text-white/40 text-sm mt-1">Sakura Speak – Screening Evaluation System</p>
                </div>

                {/* Card */}
                <div className="glass p-8 shadow-2xl">
                    <h2 className="text-lg font-semibold text-white/80 mb-6">Sign in to continue</h2>

                    <form onSubmit={handleLogin} className="space-y-5">
                        <div>
                            <label htmlFor="teacher-email" className="label">Email Address</label>
                            <input
                                id="teacher-email"
                                type="email"
                                className="input"
                                placeholder="teacher@sakura.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                autoFocus
                            />
                        </div>

                        <div>
                            <label htmlFor="teacher-password" className="label">Password</label>
                            <input
                                id="teacher-password"
                                type="password"
                                className="input"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPass(e.target.value)}
                                required
                            />
                        </div>

                        {error && (
                            <div className="glass border-red-500/30 bg-red-500/10 p-3 rounded-xl text-red-400 text-sm text-center">
                                ⚠️ {error}
                            </div>
                        )}

                        <button
                            id="btn-teacher-login"
                            type="submit"
                            className="btn-primary w-full py-3.5 mt-2"
                            disabled={loading}
                        >
                            {loading ? (
                                <span className="flex items-center gap-2 justify-center">
                                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                                    </svg>
                                    Signing in…
                                </span>
                            ) : (
                                '🔐 Sign In'
                            )}
                        </button>
                    </form>

                    <p className="text-center text-white/30 text-xs mt-6">
                        Default: teacher@sakura.com / teacher123
                    </p>
                </div>

                <p className="text-center mt-6">
                    <a href="/" className="text-sakura-400 text-sm hover:text-sakura-300 transition-colors">
                        ← Back to Student Test
                    </a>
                </p>
            </div>
        </div>
    )
}
