import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { QuizSet } from '../types'

type Tab = 'list' | 'code'

export default function Home() {
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('list')
  const [code, setCode] = useState('')
  const [sets, setSets] = useState<QuizSet[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const q = query(collection(db, 'quizSets'), where('status', '==', 'active'))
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

  const handleCodeJoin = () => {
    const trimmed = code.trim().toUpperCase()
    if (trimmed.length >= 4) navigate(`/quiz/${trimmed}`)
  }

  const diffLabel: Record<string, string> = { easy: '쉬움', medium: '보통', hard: '어려움' }
  const diffColor: Record<string, string> = {
    easy: 'text-green-400',
    medium: 'text-yellow-400',
    hard: 'text-red-400',
  }

  return (
    <div className="flex flex-col min-h-screen max-w-md mx-auto px-4">
      {/* Header */}
      <div className="text-center pt-10 pb-6">
        <div className="text-5xl mb-3">🧠</div>
        <h1 className="text-3xl font-extrabold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
          AI 퀴즈
        </h1>
        <p className="text-gray-500 text-sm mt-1">사내 교육 퀴즈 플랫폼</p>
      </div>

      {/* Tab */}
      <div className="flex bg-gray-900 rounded-2xl p-1 mb-4 border border-gray-800">
        <button
          onClick={() => setTab('list')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
            tab === 'list'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          📋 퀴즈 목록
        </button>
        <button
          onClick={() => setTab('code')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
            tab === 'code'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          🔑 코드로 입장
        </button>
      </div>

      {/* Tab Content */}
      {tab === 'list' && (
        <div className="flex-1">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <span className="animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full inline-block" />
              <p className="text-gray-500 text-sm">퀴즈 목록 불러오는 중...</p>
            </div>
          ) : sets.length === 0 ? (
            <div className="text-center py-16 bg-gray-900 rounded-2xl border border-gray-800">
              <div className="text-4xl mb-3">📭</div>
              <p className="text-gray-400 font-medium">공개된 퀴즈가 없습니다</p>
              <p className="text-gray-600 text-sm mt-1">관리자가 퀴즈를 등록하면 여기에 표시됩니다</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sets.map((set) => (
                <button
                  key={set.id}
                  onClick={() => navigate(`/quiz/${set.accessCode}`)}
                  className="w-full bg-gray-900 hover:bg-gray-800 active:scale-[0.98] border border-gray-800 hover:border-indigo-800 rounded-2xl p-4 text-left transition-all group"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-semibold text-white group-hover:text-indigo-300 transition-colors leading-snug">
                      {set.title}
                    </h3>
                    <span className="shrink-0 text-xs bg-indigo-900/60 text-indigo-300 px-2 py-0.5 rounded-lg font-mono">
                      {set.accessCode}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded-lg">
                      {set.settings?.questionCount}문제
                    </span>
                    <span className={`text-xs bg-gray-800 px-2 py-1 rounded-lg ${diffColor[set.settings?.difficulty] || 'text-gray-400'}`}>
                      {diffLabel[set.settings?.difficulty] || '보통'}
                    </span>
                    <span className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded-lg">
                      ⏱ {set.settings?.timerSeconds}초/문제
                    </span>
                    <span className="ml-auto text-xs text-indigo-400 font-semibold group-hover:text-indigo-300">
                      참여하기 →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'code' && (
        <div className="flex-1">
          <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
            <p className="text-sm text-gray-400 mb-4">
              관리자에게 받은 퀴즈 코드를 입력하세요.
            </p>
            <input
              type="text"
              placeholder="예: QUIZ01"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === 'Enter' && handleCodeJoin()}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-4 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 uppercase tracking-[0.3em] text-center text-xl font-mono mb-4"
              maxLength={10}
              autoFocus
            />
            <button
              onClick={handleCodeJoin}
              disabled={code.trim().length < 4}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-700 disabled:text-gray-500 text-white font-bold py-3.5 rounded-xl transition-colors text-base"
            >
              입장하기
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="py-6 text-center">
        <button
          onClick={() => navigate('/admin/login')}
          className="text-gray-600 hover:text-gray-400 text-xs transition-colors"
        >
          관리자 로그인
        </button>
      </div>
    </div>
  )
}
