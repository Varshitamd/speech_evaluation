import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import TestPage from './pages/TestPage'
import TeacherLogin from './pages/TeacherLogin'
import TeacherDashboard from './pages/TeacherDashboard'

function PrivateRoute({ children }) {
    const token = localStorage.getItem('token')
    return token ? children : <Navigate to="/teacher/login" replace />
}

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                {/* Public student test page */}
                <Route path="/" element={<TestPage />} />

                {/* Teacher auth */}
                <Route path="/teacher/login" element={<TeacherLogin />} />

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
        </BrowserRouter>
    )
}
