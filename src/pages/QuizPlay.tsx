import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import Timer from '../components/Timer'

export default function QuizPlay() {
  const navigate = useNavigate()
  const { questions, currentQuestionIndex, currentSet, nickname, answers, recordAnswer, nextQuestion } = useStore()

  const [selected, setSelected] = useState<string | null>(null)
  const [questionStartTime, setQuestionStartTime] = useState(Date.now())
  const [showTimeout, setShowTimeout] = useState(false)
  const [timerKey, setTimerKey] = useState(0)
  const [answered, setAnswered] = useState(false)

  useEffect(() => {
    if (!currentSet || !nickname || questions.length === 0) {
      navigate('/')
    }
  }, [currentSet, nickname, questions, navigate])

  useEffect(() => {
    setSelected(null)
    setAnswered(false)
    setShowTimeout(false)
    setQuestionStartTime(Date.now())
    setTimerKey((k) => k + 1)
  }, [currentQuestionIndex])

  const currentQuestion = questions[currentQuestionIndex]
  const isLast = currentQuestionIndex >= questions.length - 1

  const handleAnswer = useCallback((answer: string, timedOut = false) => {
    if (answered) return
    setAnswered(true)
    const timeSpentMs = Date.now() - questionStartTime
    setSelected(answer)

    recordAnswer(currentQuestion.id, answer, timeSpentMs)

    setTimeout(() => {
      if (isLast) {
        navigate('/results')
      } else {
        nextQuestion()
      }
    }, timedOut ? 500 : 300)
  }, [answered, questionStartTime, currentQuestion, recordAnswer, isLast, navigate, nextQuestion])

  const handleTimeout = useCallback(() => {
    if (answered) return
    setShowTimeout(true)
    handleAnswer('', true)
  }, [answered, handleAnswer])

  if (!currentQuestion) return null

  const progress = ((currentQuestionIndex + 1) / questions.length) * 100

  return (
    <div className="min-h-screen flex flex-col max-w-xl mx-auto px-4 py-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm text-gray-400">
              {currentQuestionIndex + 1} / {questions.length}
            </span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-2">
            <div
              className="bg-indigo-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        <div className="ml-4">
          <Timer
            key={timerKey}
            seconds={currentSet!.settings.timerSeconds}
            onExpire={handleTimeout}
            running={!answered}
          />
        </div>
      </div>

      {/* Question */}
      <div className="bg-gray-900 rounded-2xl p-5 border border-gray-800 mb-4 flex-shrink-0">
        <div className="text-xs text-indigo-400 mb-2">문제 {currentQuestionIndex + 1}</div>
        <p className="text-lg font-medium leading-relaxed">{currentQuestion.question}</p>
      </div>

      {/* Options */}
      <div className="space-y-2 flex-1">
        {currentQuestion.type === 'multiple' && currentQuestion.options?.map((opt, i) => (
          <button
            key={i}
            onClick={() => !answered && handleAnswer(opt)}
            disabled={answered}
            className={`w-full text-left px-4 py-3.5 rounded-2xl border text-sm font-medium transition-all ${
              selected === opt
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-gray-900 border-gray-800 text-gray-200 hover:bg-gray-800 hover:border-gray-600 disabled:opacity-60'
            }`}
          >
            <span className="text-gray-400 mr-3">{i + 1}.</span>
            {opt}
          </button>
        ))}

        {currentQuestion.type === 'short' && (
          <ShortAnswerInput
            onSubmit={(val) => handleAnswer(val)}
            disabled={answered}
          />
        )}
      </div>

      {showTimeout && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 pointer-events-none">
          <div className="bg-red-900 border border-red-700 rounded-2xl px-8 py-6 text-center animate-bounce">
            <div className="text-4xl mb-2">⏰</div>
            <p className="text-xl font-bold text-red-300">시간 초과!</p>
          </div>
        </div>
      )}

      <div className="mt-4 pb-2 text-center">
        <span className="text-sm text-gray-500">{nickname}</span>
      </div>
    </div>
  )
}

function ShortAnswerInput({ onSubmit, disabled }: { onSubmit: (val: string) => void; disabled: boolean }) {
  const [value, setValue] = useState('')
  return (
    <div className="flex gap-2">
      <input
        type="text"
        placeholder="정답을 입력하세요"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && value.trim() && !disabled && onSubmit(value.trim())}
        disabled={disabled}
        className="flex-1 bg-gray-900 border border-gray-800 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 disabled:opacity-60"
      />
      <button
        onClick={() => value.trim() && !disabled && onSubmit(value.trim())}
        disabled={disabled || !value.trim()}
        className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-700 disabled:text-gray-500 text-white px-5 rounded-xl font-bold transition-colors"
      >
        제출
      </button>
    </div>
  )
}
