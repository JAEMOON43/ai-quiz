import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import AdminRoute from './components/AdminRoute'
import Home from './pages/Home'
import AdminLogin from './pages/AdminLogin'
import AdminDashboard from './pages/AdminDashboard'
import CreateQuizSet from './pages/CreateQuizSet'
import ReviewQuestions from './pages/ReviewQuestions'
import NicknameInput from './pages/NicknameInput'
import QuizPlay from './pages/QuizPlay'
import Results from './pages/Results'
import Leaderboard from './pages/Leaderboard'

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <div className="min-h-screen bg-gray-950 text-white">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/admin/create" element={<AdminRoute><CreateQuizSet /></AdminRoute>} />
          <Route path="/admin/review" element={<AdminRoute><ReviewQuestions /></AdminRoute>} />
          <Route path="/quiz" element={<Navigate to="/" replace />} />
          <Route path="/quiz/:code" element={<NicknameInput />} />
          <Route path="/play" element={<QuizPlay />} />
          <Route path="/results" element={<Results />} />
          <Route path="/leaderboard/:setId" element={<Leaderboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
