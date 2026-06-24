import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { doc, onSnapshot, getDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { RankingEntry, QuizSet } from '../types'
import { useStore } from '../store/useStore'

export default function Leaderboard() {
  const { setId } = useParams<{ setId: string }>()
  const navigate = useNavigate()
  const { nickname } = useStore()
  const [rankings, setRankings] = useState<RankingEntry[]>([])
  const [quizSet, setQuizSet] = useState<QuizSet | null>(null)

  useEffect(() => {
    if (!setId) return

    getDoc(doc(db, 'quizSets', setId)).then((snap) => {
      if (snap.exists()) setQuizSet({ id: snap.id, ...snap.data() } as QuizSet)
    })

    const unsub = onSnapshot(doc(db, 'leaderboards', setId), (snap) => {
      if (snap.exists()) {
        setRankings(snap.data().rankings || [])
      }
    })
    return () => unsub()
  }, [setId])

  const getMedal = (rank: number) => {
    if (rank === 1) return '🥇'
    if (rank === 2) return '🥈'
    if (rank === 3) return '🥉'
    return `#${rank}`
  }

  const formatTime = (ms: number) => {
    const s = Math.round(ms / 1000)
    const m = Math.floor(s / 60)
    const sec = s % 60
    return m > 0 ? `${m}분 ${sec}초` : `${sec}초`
  }

  return (
    <div className="min-h-screen p-4 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6 pt-4">
        <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-white">←</button>
        <div>
          <h1 className="text-xl font-bold">🏅 리더보드</h1>
          {quizSet && <p className="text-gray-400 text-sm">{quizSet.title}</p>}
        </div>
      </div>

      {rankings.length === 0 ? (
        <div className="text-center text-gray-500 py-10 bg-gray-900 rounded-2xl border border-gray-800">
          아직 응시자가 없습니다
        </div>
      ) : (
        <div className="space-y-2">
          {rankings.map((entry, i) => {
            const isMe = entry.nickname === nickname
            return (
              <div
                key={i}
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl border transition-colors ${
                  isMe
                    ? 'bg-indigo-900 border-indigo-700'
                    : i < 3
                    ? 'bg-gray-900 border-gray-700'
                    : 'bg-gray-900 border-gray-800'
                }`}
              >
                <div className="w-10 text-center font-bold text-lg shrink-0">
                  {getMedal(entry.rank)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white truncate">{entry.nickname}</span>
                    {isMe && <span className="text-xs text-indigo-300 bg-indigo-800 px-2 py-0.5 rounded-full">나</span>}
                    {entry.department && (
                      <span className="text-xs text-gray-500">{entry.department}</span>
                    )}
                  </div>
                  <div className="text-xs text-gray-400">{formatTime(entry.totalTimeMs)}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-bold text-indigo-400">{entry.score}점</div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
