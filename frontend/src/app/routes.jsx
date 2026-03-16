import { Routes, Route, Navigate } from 'react-router-dom'
import TestPage from '../features/student-test/page'
import Login from '../features/auth/Login'
import TeacherDashboard from '../features/teacher-dashboard/page'

function PrivateRoute({ children }) {
    const token = localStorage.getItem('token')
    return token ? children : <Navigate to="/teacher/login" replace />
}

export default function AppRoutes() {
    return (
        <Routes>
            {/* Public student test page */}
            <Route path="/" element={<TestPage />} />

            {/* Teacher auth */}
            <Route path="/teacher/login" element={<Login />} />

            {/* Protected teacher dashboard */}
            <Route
                path="/teacher/dashboard"
                element={
                    <PrivateRoute>
                        <TeacherDashboard />
                    </PrivateRoute>
                }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    )
}
