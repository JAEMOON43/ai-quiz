import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { collection, addDoc, doc, setDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase'
import { Question, QuizSettings } from '../types'

function generateCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase()
}

export default function ReviewQuestions() {
  const location = useLocation()
  const navigate = useNavigate()
  const { questions: initialQuestions, title, settings } = location.state as {
    questions: Question[]
    title: string
    settings: QuizSettings
  }

  const [questions, setQuestions] = useState<Question[]>(initialQuestions)
  const [saving, setSaving] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const updateQuestion = (id: string, field: string, value: string) => {
    setQuestions((qs) =>
      qs.map((q) => (q.id === id || q.order === Number(id) ? { ...q, [field]: value } : q))
    )
  }

  const removeQuestion = (order: number) => {
    setQuestions((qs) => qs.filter((q) => q.order !== order).map((q, i) => ({ ...q, order: i + 1 })))
  }

  const saveAndPublish = async () => {
    setSaving(true)
    try {
      const accessCode = generateCode()
      const setRef = await addDoc(collection(db, 'quizSets'), {
        title,
        description: '',
        status: 'active',
        accessCode,
        settings,
        shareUrl: `${window.location.origin}/quiz/${accessCode}`,
        createdAt: serverTimestamp(),
        createdBy: 'admin',
      })

      for (const q of questions) {
        await addDoc(collection(db, 'quizSets', setRef.id, 'questions'), {
          order: q.order,
          type: q.type,
          question: q.question,
          options: q.options || [],
          answer: q.answer,
          explanation: q.explanation,
          createdAt: serverTimestamp(),
        })
      }

      await setDoc(doc(db, 'leaderboards', setRef.id), {
        updatedAt: serverTimestamp(),
        rankings: [],
      })

      navigate('/admin', { state: { successCode: accessCode } })
    } catch (e) {
      console.error(e)
      alert('저장에 실패했습니다.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen p-4 max-w-xl mx-auto pb-24">
      <div className="flex items-center gap-3 mb-4 pt-4">
        <button onClick={() => navigate('/admin/create')} className="text-gray-400 hover:text-white">←</button>
        <h1 className="text-xl font-bold">문제 검토</h1>
        <span className="text-gray-500 text-sm ml-auto">{questions.length}문제</span>
      </div>

      <div className="bg-gray-900 rounded-2xl px-4 py-3 border border-gray-800 mb-4">
        <span className="text-xs text-gray-400">세트 제목</span>
        <p className="font-semibold">{title}</p>
      </div>

      <div className="space-y-3">
        {questions.map((q) => (
          <div key={q.order} className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
            <button
              className="w-full flex items-center justify-between px-4 py-3 text-left"
              onClick={() => setExpandedId(expandedId === String(q.order) ? null : String(q.order))}
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <span className="text-xs bg-indigo-900 text-indigo-300 px-2 py-0.5 rounded-full shrink-0">
                  Q{q.order}
                </span>
                <span className="text-sm truncate">{q.question}</span>
              </div>
              <span className="text-gray-500 ml-2">{expandedId === String(q.order) ? '▲' : '▼'}</span>
            </button>

            {expandedId === String(q.order) && (
              <div className="px-4 pb-4 border-t border-gray-800 pt-3 space-y-3">
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">문제</label>
                  <textarea
                    value={q.question}
                    onChange={(e) => updateQuestion(String(q.order), 'question', e.target.value)}
                    className="w-full bg-gray-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none resize-none"
                    rows={2}
                  />
                </div>
                {q.options?.length > 0 && (
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">보기</label>
                    {q.options.map((opt, i) => (
                      <div key={i} className={`flex items-center gap-2 mb-1 ${opt === q.answer ? 'text-green-400' : ''}`}>
                        <span className="text-xs w-4 shrink-0">{i + 1}.</span>
                        <input
                          value={opt}
                          onChange={(e) => {
                            const newOpts = [...q.options]
                            newOpts[i] = e.target.value
                            setQuestions((qs) =>
                              qs.map((item) => item.order === q.order ? { ...item, options: newOpts } : item)
                            )
                          }}
                          className="flex-1 bg-gray-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none"
                        />
                        {opt === q.answer && <span className="text-xs text-green-400">✓</span>}
                      </div>
                    ))}
                  </div>
                )}
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">정답</label>
                  <input
                    value={q.answer}
                    onChange={(e) => updateQuestion(String(q.order), 'answer', e.target.value)}
                    className="w-full bg-gray-800 rounded-xl px-3 py-2 text-sm text-green-300 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">해설</label>
                  <textarea
                    value={q.explanation}
                    onChange={(e) => updateQuestion(String(q.order), 'explanation', e.target.value)}
                    className="w-full bg-gray-800 rounded-xl px-3 py-2 text-sm text-gray-300 focus:outline-none resize-none"
                    rows={3}
                  />
                </div>
                <button
                  onClick={() => removeQuestion(q.order)}
                  className="text-xs text-red-400 hover:text-red-300"
                >
                  🗑 문제 삭제
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-full max-w-xl px-4">
        <button
          onClick={saveAndPublish}
          disabled={saving || questions.length === 0}
          className="w-full bg-green-600 hover:bg-green-500 disabled:bg-gray-700 disabled:text-gray-500 text-white font-bold py-4 rounded-2xl text-lg transition-colors flex items-center justify-center gap-2 shadow-2xl"
        >
          {saving ? (
            <>
              <span className="animate-spin inline-block w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
              저장 중...
            </>
          ) : (
            '✅ 저장하고 공개하기'
          )}
        </button>
      </div>
    </div>
  )
}
