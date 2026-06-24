import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  collection, addDoc, doc, setDoc, getDoc,
  runTransaction, serverTimestamp, Timestamp,
} from 'firebase/firestore'
import { db } from '../firebase'
import { useStore } from '../store/useStore'

interface ResultItem {
  questionId: string
  isCorrect: boolean
  correctAnswer: string
  explanation: string
}

interface SubmitResponse {
  submissionId: string
  score: number
  totalQuestions: number
  totalTimeMs: number
  rank: number
  results: ResultItem[]
}

async function submitQuizDirect(
  setId: string,
  nickname: string,
  department: string | null,
  answers: { questionId: string; selectedAnswer: string; timeSpentMs: number }[],
  questions: { id: string; answer: string; explanation: string }[]
): Promise<SubmitResponse> {
  // 채점
  let score = 0
  let totalTimeMs = 0
  const results: ResultItem[] = []

  for (const ans of answers) {
    const q = questions.find((x) => x.id === ans.questionId)
    if (!q) continue
    const isCorrect = ans.selectedAnswer.trim().toLowerCase() === q.answer.trim().toLowerCase()
    if (isCorrect) score++
    totalTimeMs += ans.timeSpentMs
    results.push({ questionId: ans.questionId, isCorrect, correctAnswer: q.answer, explanation: q.explanation })
  }

  // submission 저장
  const submissionRef = await addDoc(
    collection(db, 'quizSets', setId, 'submissions'),
    {
      nickname,
      department: department || null,
      score,
      totalQuestions: answers.length,
      totalTimeMs,
      submittedAt: serverTimestamp(),
      answers: answers.map((a) => ({
        ...a,
        isCorrect: results.find((r) => r.questionId === a.questionId)?.isCorrect ?? false,
      })),
    }
  )

  // 리더보드 업데이트 (트랜잭션)
  const leaderboardRef = doc(db, 'leaderboards', setId)
  let myRank = 1

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(leaderboardRef)
    const existing: {
      rank: number; nickname: string; department: string | null
      score: number; totalTimeMs: number; submittedAt: Timestamp
    }[] = snap.exists() ? (snap.data()?.rankings ?? []) : []

    const filtered = existing.filter((e) => e.nickname !== nickname)
    filtered.push({ nickname, department: department || null, score, totalTimeMs, submittedAt: Timestamp.now(), rank: 0 })
    filtered.sort((a, b) => b.score !== a.score ? b.score - a.score : a.totalTimeMs - b.totalTimeMs)

    const ranked = filtered.slice(0, 50).map((e, i) => ({ ...e, rank: i + 1 }))
    myRank = (ranked.findIndex((e) => e.nickname === nickname) + 1) || ranked.length

    tx.set(leaderboardRef, { updatedAt: serverTimestamp(), rankings: ranked })
  })

  return { submissionId: submissionRef.id, score, totalQuestions: answers.length, totalTimeMs, rank: myRank, results }
}

export default function Results() {
  const navigate = useNavigate()
  const { nickname, department, currentSet, questions, answers, resetSession } = useStore()
  const [result, setResult] = useState<SubmitResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!currentSet || !nickname || answers.length === 0) { navigate('/'); return }

    const submit = async () => {
      try {
        const res = await submitQuizDirect(
          currentSet.id,
          nickname,
          department,
          answers,
          questions.map((q) => ({ id: q.id, answer: q.answer, explanation: q.explanation }))
        )
        setResult(res)
      } catch (e) {
        console.error(e)
        setError('결과를 저장하지 못했습니다.')
      } finally {
        setLoading(false)
      }
    }
    submit()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleRetry = () => {
    const code = currentSet?.accessCode
    resetSession()
    navigate(code ? `/quiz/${code}` : '/')
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <span className="animate-spin w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full inline-block" />
        <p className="text-gray-400">결과 저장 중...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 px-4">
        <p className="text-red-400">{error}</p>
        <button onClick={() => navigate('/')} className="text-indigo-400">홈으로</button>
      </div>
    )
  }

  if (!result) return null

  const percentage = Math.round((result.score / result.totalQuestions) * 100)
  const totalSec = Math.round(result.totalTimeMs / 1000)
  const getScoreEmoji = () => {
    if (percentage >= 90) return '🏆'
    if (percentage >= 70) return '🎉'
    if (percentage >= 50) return '👍'
    return '💪'
  }

  return (
    <div className="min-h-screen p-4 max-w-xl mx-auto pb-6">
      <div className="pt-6 text-center mb-6">
        <div className="text-6xl mb-3">{getScoreEmoji()}</div>
        <h1 className="text-2xl font-bold mb-1">{nickname}님의 결과</h1>
        <p className="text-gray-400 text-sm">{currentSet?.title}</p>
      </div>

      <div className="bg-gray-900 rounded-2xl p-5 border border-gray-800 mb-4">
        <div className="grid grid-cols-3 divide-x divide-gray-800">
          <div className="text-center px-3">
            <div className="text-3xl font-extrabold text-indigo-400">{result.score}/{result.totalQuestions}</div>
            <div className="text-xs text-gray-500 mt-1">점수</div>
          </div>
          <div className="text-center px-3">
            <div className="text-3xl font-extrabold text-yellow-400">{percentage}%</div>
            <div className="text-xs text-gray-500 mt-1">정답률</div>
          </div>
          <div className="text-center px-3">
            <div className="text-3xl font-extrabold text-green-400">#{result.rank}</div>
            <div className="text-xs text-gray-500 mt-1">순위</div>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-gray-800 text-center">
          <span className="text-sm text-gray-400">총 소요시간: </span>
          <span className="text-sm text-white font-medium">{totalSec}초</span>
        </div>
      </div>

      <div className="space-y-3 mb-6">
        <h3 className="font-semibold text-gray-300">문제별 결과</h3>
        {questions.map((q, i) => {
          const r = result.results.find((x) => x.questionId === q.id)
          const userAnswer = answers[i]?.selectedAnswer
          return (
            <div key={q.id} className={`bg-gray-900 rounded-2xl p-4 border ${r?.isCorrect ? 'border-green-800' : 'border-red-900'}`}>
              <div className="flex items-start gap-2 mb-2">
                <span className={`text-sm font-bold shrink-0 ${r?.isCorrect ? 'text-green-400' : 'text-red-400'}`}>
                  {r?.isCorrect ? '✓' : '✗'}
                </span>
                <p className="text-sm text-gray-200">{q.question}</p>
              </div>
              {!r?.isCorrect && (
                <div className="ml-4 text-xs space-y-1">
                  <p><span className="text-red-400">내 답: </span>{userAnswer || '시간초과'}</p>
                  <p><span className="text-green-400">정답: </span>{r?.correctAnswer}</p>
                </div>
              )}
              {r?.explanation && (
                <div className="ml-4 mt-2 text-xs text-gray-400 bg-gray-800 rounded-lg p-2">
                  💡 {r.explanation}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => navigate(`/leaderboard/${currentSet?.id}`)}
          className="flex-1 bg-gray-800 hover:bg-gray-700 text-white font-bold py-3.5 rounded-2xl transition-colors"
        >
          🏅 리더보드
        </button>
        <button
          onClick={handleRetry}
          className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3.5 rounded-2xl transition-colors"
        >
          🔄 재도전
        </button>
      </div>
    </div>
  )
}
