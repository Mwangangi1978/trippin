import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QuizPage } from './pages/quiz/QuizPage'

// Lazy-load the entire admin panel so quiz visitors don't download it
const AdminLayout    = lazy(() => import('./pages/admin/AdminLayout').then(m => ({ default: m.AdminLayout })))
const QuestionsPage  = lazy(() => import('./pages/admin/QuestionsPage').then(m => ({ default: m.QuestionsPage })))
const PersonasPage   = lazy(() => import('./pages/admin/PersonasPage').then(m => ({ default: m.PersonasPage })))
const ResponsesPage  = lazy(() => import('./pages/admin/ResponsesPage').then(m => ({ default: m.ResponsesPage })))
const SettingsPage   = lazy(() => import('./pages/admin/SettingsPage').then(m => ({ default: m.SettingsPage })))

const AdminFallback = () => (
  <div className="loading-screen"><span className="spinner" /> Loading admin…</div>
)

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public quiz */}
        <Route path="/" element={<QuizPage />} />

        {/* Admin panel — lazy loaded */}
        <Route
          path="/admin"
          element={
            <Suspense fallback={<AdminFallback />}>
              <AdminLayout />
            </Suspense>
          }
        >
          <Route index element={<Navigate to="/admin/responses" replace />} />
          <Route path="questions" element={<Suspense fallback={<AdminFallback />}><QuestionsPage /></Suspense>} />
          <Route path="personas"  element={<Suspense fallback={<AdminFallback />}><PersonasPage /></Suspense>} />
          <Route path="responses" element={<Suspense fallback={<AdminFallback />}><ResponsesPage /></Suspense>} />
          <Route path="settings"  element={<Suspense fallback={<AdminFallback />}><SettingsPage /></Suspense>} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
