import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import BottomNav from './components/BottomNav'
import HomePage from './pages/HomePage'
import NewRecordPage from './pages/NewRecordPage'
import RecordDetailPage from './pages/RecordDetailPage'
import EditRecordPage from './pages/EditRecordPage'
import StatsPage from './pages/StatsPage'
import OnboardingPage from './pages/OnboardingPage'

function ProtectedLayout() {
  const done = localStorage.getItem('onboarding_complete')
  if (!done) return <Navigate to="/onboarding" replace />
  return (
    <div className="pb-20">
      <Outlet />
      <BottomNav />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route element={<ProtectedLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/stats" element={<StatsPage />} />
        </Route>
        <Route path="/new" element={<NewRecordPage />} />
        <Route path="/record/:id" element={<RecordDetailPage />} />
        <Route path="/edit/:id" element={<EditRecordPage />} />
      </Routes>
    </BrowserRouter>
  )
}
