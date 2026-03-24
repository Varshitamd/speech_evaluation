import api from '../../../shared/api/base'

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

/** Convert Japanese text to Romaji using backend utility. */
export const convertToRomaji = (text) => api.post('/api/romanize', { text })
