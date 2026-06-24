import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { Question, QuizSet } from '../types'
import { useStore } from '../store/useStore'

export default function NicknameInput() {
  const { code } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const { setNickname, setCurrentSet } = useStore()

  const [nickname, setNick] = useState('')
  const [department, setDepartment] = useState('')
  const [quizSet, setQuizSet] = useState<QuizSet | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const findSet = async () => {
      try {
        const q = query(collection(db, 'quizSets'), where('accessCode', '==', code?.toUpperCase()))
        const snap = await getDocs(q)
        if (snap.empty) {
          setError('퀴즈를 찾을 수 없습니다. 코드를 확인해주세요.')
        } else {
          setQuizSet({ id: snap.docs[0].id, ...snap.docs[0].data() } as QuizSet)
        }
      } catch {
        setError('서버 오류가 발생했습니다.')
      } finally {
        setLoading(false)
      }
    }
    findSet()
  }, [code])

  const handleStart = async () => {
    const trimmed = nickname.trim()
    if (trimmed.length < 2) { setError('닉네임은 최소 2자 이상이어야 합니다.'); return }
    if (trimmed.length > 10) { setError('닉네임은 최대 10자까지 입력 가능합니다.'); return }
    if (!quizSet) return

    try {
      const questionsSnap = await getDocs(
        collection(db, 'quizSets', quizSet.id, 'questions')
      )
      const questions: Question[] = questionsSnap.docs
        .map((d) => ({ id: d.id, ...d.data() } as Question))
        .sort((a, b) => a.order - b.order)

      setNickname(trimmed, department.trim() || undefined)
      setCurrentSet(quizSet, questions)
      navigate('/play')
    } catch {
      setError('문제를 불러오지 못했습니다.')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-400">
        불러오는 중...
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4">
      <div className="w-full max-w-sm">
        {error && !quizSet ? (
          <div className="text-center">
            <div className="text-5xl mb-4">❌</div>
            <p className="text-red-400 mb-4">{error}</p>
            <button onClick={() => navigate('/')} className="text-indigo-400 hover:text-indigo-300">
              홈으로 돌아가기
            </button>
          </div>
        ) : (
          <>
            <div className="text-center mb-8">
              <div className="text-4xl mb-3">👤</div>
              <h1 className="text-2xl font-bold">{quizSet?.title}</h1>
              <p className="text-gray-400 text-sm mt-2">
                {quizSet?.settings?.questionCount}문제 • {quizSet?.settings?.timerSeconds}초/문제
              </p>
            </div>

            <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
              <div className="mb-4">
                <label className="block text-sm text-gray-400 mb-2">닉네임 *</label>
                <input
                  type="text"
                  placeholder="2~10자 닉네임"
                  value={nickname}
                  onChange={(e) => { setNick(e.target.value); setError('') }}
                  onKeyDown={(e) => e.key === 'Enter' && handleStart()}
                  maxLength={10}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm text-gray-400 mb-2">부서/팀 (선택)</label>
                <input
                  type="text"
                  placeholder="예: 개발팀, 마케팅"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
              {error && <p className="text-red-400 text-sm mb-3">{error}</p>}
              <button
                onClick={handleStart}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl transition-colors"
              >
                퀴즈 시작!
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
