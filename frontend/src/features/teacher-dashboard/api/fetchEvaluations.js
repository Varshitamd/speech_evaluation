import api from '../../../shared/api/base'

/** Fetch all submissions (protected). */
export const fetchSubmissions = () => api.get('/api/teacher/submissions')

/** Fetch teacher profile (protected). */
export const fetchTeacherProfile = () => api.get('/api/teacher/me')

/**
 * Save score + feedback for a submission (protected).
 * @param {number} id
 * @param {number} score   – 0–10
 * @param {string} feedback
 */
export const evaluateSubmission = (id, score, feedback) =>
    api.put(`/api/teacher/evaluate/${id}`, { score, feedback })
