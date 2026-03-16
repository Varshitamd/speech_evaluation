import api from '../../shared/api/base'

/** Login and receive a JWT token. */
export const teacherLogin = (email, password) =>
    api.post('/api/teacher/login', { email, password })
