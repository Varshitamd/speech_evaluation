import { BrowserRouter } from 'react-router-dom'
import AppRoutes from './app/routes'
import Layout from './app/layout'
import './shared/styles/theme.css'

export default function App() {
    return (
        <BrowserRouter>
            <Layout>
                <AppRoutes />
            </Layout>
        </BrowserRouter>
    )
}
