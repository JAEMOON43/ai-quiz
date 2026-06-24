import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { collection, getDocs, doc, updateDoc, query } from 'firebase/firestore'
import { db } from '../firebase'
import { QuizSet } from '../types'

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [quizSets, setQuizSets] = useState<QuizSet[]>([])
  const [loading, setLoading] = useState(true)

  const loadSets = async () => {
    setLoading(true)
    try {
      const q = query(collection(db, 'quizSets'))
      const snap = await getDocs(q)
      const sets = snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as QuizSet))
        .sort((a, b) => {
          const aTime = (a.createdAt as unknown as { seconds: number })?.seconds ?? 0
          const bTime = (b.createdAt as unknown as { seconds: number })?.seconds ?? 0
          return bTime - aTime
        })
      setQuizSets(sets)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadSets() }, [])

  const toggleStatus = async (set: QuizSet) => {
    const newStatus = set.status === 'active' ? 'closed' : 'active'
    await updateDoc(doc(db, 'quizSets', set.id), { status: newStatus })
    setQuizSets((prev) =>
      prev.map((s) => (s.id === set.id ? { ...s, status: newStatus } : s))
    )
  }

  const logout = () => {
    sessionStorage.removeItem('isAdmin')
    navigate('/')
  }

  const statusLabel: Record<string, string> = {
    draft: '초안',
    active: '공개',
    closed: '종료',
  }
  const statusColor: Record<string, string> = {
    draft: 'bg-gray-700 text-gray-300',
    active: 'bg-green-800 text-green-300',
    closed: 'bg-red-900 text-red-300',
  }

  return (
    <div className="min-h-screen p-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6 pt-4">
        <h1 className="text-2xl font-bold">📊 관리자 대시보드</h1>
        <button onClick={logout} className="text-sm text-gray-400 hover:text-red-400 transition-colors">
          로그아웃
        </button>
      </div>

      <button
        onClick={() => navigate('/admin/create')}
        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-4 rounded-2xl mb-6 text-lg transition-colors flex items-center justify-center gap-2"
      >
        <span>+</span> 새 퀴즈 세트 생성
      </button>

      {loading ? (
        <div className="text-center text-gray-500 py-10">불러오는 중...</div>
      ) : quizSets.length === 0 ? (
        <div className="text-center text-gray-500 py-10 bg-gray-900 rounded-2xl border border-gray-800">
          아직 퀴즈 세트가 없습니다
        </div>
      ) : (
        <div className="space-y-3">
          {quizSets.map((set) => (
            <div key={set.id} className="bg-gray-900 rounded-2xl p-4 border border-gray-800 shadow">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-white">{set.title}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${statusColor[set.status]}`}>
                      {statusLabel[set.status]}
                    </span>
                  </div>
                  <div className="flex gap-3 mt-1 text-sm text-gray-400">
                    <span>코드: <span className="font-mono text-indigo-400">{set.accessCode}</span></span>
                    <span>•</span>
                    <span>{set.settings?.questionCount}문제</span>
                    <span>•</span>
                    <span>{set.settings?.timerSeconds}초/문제</span>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => navigate(`/leaderboard/${set.id}`)}
                    className="text-xs bg-gray-700 hover:bg-gray-600 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    리더보드
                  </button>
                  <button
                    onClick={() => toggleStatus(set)}
                    className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                      set.status === 'active'
                        ? 'bg-red-900 hover:bg-red-800 text-red-300'
                        : 'bg-green-900 hover:bg-green-800 text-green-300'
                    }`}
                  >
                    {set.status === 'active' ? '종료' : '공개'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
