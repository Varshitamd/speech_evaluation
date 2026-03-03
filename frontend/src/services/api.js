import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({
    baseURL: BASE_URL,
})

// Attach JWT token to every request if present
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token')
    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

// ── Student API ────────────────────────────────────────────────────────────

/** Fetch one phrase for the test. */
export const fetchPhrase = () => api.get('/api/phrase')

/**
 * Submit student recording.
 * @param {FormData} formData  – must contain student_name, student_email,
 *                               student_phone, phrase_id, audio (File)
 */
export const submitRecording = (formData) =>
    api.post('/api/submit', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    })

// ── Teacher API ────────────────────────────────────────────────────────────

/** Login and receive a JWT token. */
export const teacherLogin = (email, password) =>
    api.post('/api/teacher/login', { email, password })

/** Fetch all submissions (protected). */
export const fetchSubmissions = () => api.get('/api/teacher/submissions')

/**
 * Save score + feedback for a submission (protected).
 * @param {number} id
 * @param {number} score   – 0–10
 * @param {string} feedback
 */
export const evaluateSubmission = (id, score, feedback) =>
    api.put(`/api/teacher/evaluate/${id}`, { score, feedback })

export default api
