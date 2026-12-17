import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppStoreProvider } from './store/AppStore'
import { ToastProvider } from './components/ui'
import Landing from './pages/Landing'
import AdminLogin from './pages/admin/AdminLogin'
import AdminLayout from './pages/admin/AdminLayout'
import Dashboard from './pages/admin/Dashboard'
import Barbers from './pages/admin/Barbers'
import Services from './pages/admin/Services'
import WorkingHoursPage from './pages/admin/WorkingHours'
import Users from './pages/admin/Users'
import ChangePassword from './pages/admin/ChangePassword'
import { applyHomeScreenIcon } from './lib/homeScreenIcon'
import { initInstallPrompt } from './lib/install'
import { ADMIN_BASE, adminPath } from './lib/adminPath'
import './index.css'

/** Troca o ícone da tela inicial entre cliente e admin conforme a rota. */
function HomeScreenIcon() {
  const { pathname } = useLocation()
  useEffect(() => applyHomeScreenIcon(pathname), [pathname])
  return null
}

initInstallPrompt()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Respect the OS "reduce motion" setting for every Framer Motion animation */}
    <MotionConfig reducedMotion="user">
      <AppStoreProvider>
        <ToastProvider>
          <BrowserRouter>
            <HomeScreenIcon />
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path={adminPath('login')} element={<AdminLogin />} />
              <Route path={ADMIN_BASE} element={<AdminLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="barbeiros" element={<Barbers />} />
                <Route path="servicos" element={<Services />} />
                <Route path="horarios" element={<WorkingHoursPage />} />
                <Route path="usuarios" element={<Users />} />
                <Route path="trocar-senha" element={<ChangePassword />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AppStoreProvider>
    </MotionConfig>
  </StrictMode>,
)
