import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { QuizSet } from '../types'

export default function QuizList() {
  const navigate = useNavigate()
  const [sets, setSets] = useState<QuizSet[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const q = query(
          collection(db, 'quizSets'),
          where('status', '==', 'active')
        )
        const snap = await getDocs(q)
        const sorted = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as QuizSet))
          .sort((a, b) => {
            const aTime = (a.createdAt as unknown as { seconds: number })?.seconds ?? 0
            const bTime = (b.createdAt as unknown as { seconds: number })?.seconds ?? 0
            return bTime - aTime
          })
        setSets(sorted)
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const diffLabel: Record<string, string> = { easy: '쉬움', medium: '보통', hard: '어려움' }

  return (
    <div className="min-h-screen p-4 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6 pt-4">
        <button onClick={() => navigate('/')} className="text-gray-400 hover:text-white">←</button>
        <h1 className="text-xl font-bold">퀴즈 목록</h1>
      </div>

      {loading ? (
        <div className="text-center text-gray-500 py-10">불러오는 중...</div>
      ) : sets.length === 0 ? (
        <div className="text-center text-gray-500 py-10 bg-gray-900 rounded-2xl border border-gray-800">
          공개된 퀴즈가 없습니다
        </div>
      ) : (
        <div className="space-y-3">
          {sets.map((set) => (
            <button
              key={set.id}
              onClick={() => navigate(`/quiz/${set.accessCode}`)}
              className="w-full bg-gray-900 hover:bg-gray-800 border border-gray-800 rounded-2xl p-4 text-left transition-colors"
            >
              <h3 className="font-semibold text-white mb-1">{set.title}</h3>
              <div className="flex gap-3 text-sm text-gray-400">
                <span>{set.settings?.questionCount}문제</span>
                <span>•</span>
                <span>{diffLabel[set.settings?.difficulty] || '보통'}</span>
                <span>•</span>
                <span>{set.settings?.timerSeconds}초/문제</span>
                <span className="ml-auto font-mono text-indigo-400">{set.accessCode}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
