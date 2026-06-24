import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Question, QuizSet } from '../types'

interface QuizSession {
  nickname: string
  department: string | null
  currentSetId: string | null
  currentSet: QuizSet | null
  questions: Question[]
  currentQuestionIndex: number
  answers: { questionId: string; selectedAnswer: string; timeSpentMs: number }[]
  startTime: number | null
}

interface AppStore extends QuizSession {
  setNickname: (nickname: string, department?: string | null) => void
  setCurrentSet: (set: QuizSet, questions: Question[]) => void
  recordAnswer: (questionId: string, answer: string, timeSpentMs: number) => void
  nextQuestion: () => void
  resetSession: () => void
}

const initialSession: QuizSession = {
  nickname: '',
  department: null,
  currentSetId: null,
  currentSet: null,
  questions: [],
  currentQuestionIndex: 0,
  answers: [],
  startTime: null,
}

export const useStore = create<AppStore>()(
  persist(
    (set) => ({
      ...initialSession,

      setNickname: (nickname, department = null) =>
        set({ nickname, department: department ?? null }),

      setCurrentSet: (currentSet, questions) =>
        set({
          currentSet,
          currentSetId: currentSet.id,
          questions,
          currentQuestionIndex: 0,
          answers: [],
          startTime: Date.now(),
        }),

      recordAnswer: (questionId, selectedAnswer, timeSpentMs) =>
        set((state) => ({
          answers: [...state.answers, { questionId, selectedAnswer, timeSpentMs }],
        })),

      nextQuestion: () =>
        set((state) => ({
          currentQuestionIndex: state.currentQuestionIndex + 1,
        })),

      resetSession: () =>
        set({ ...initialSession }),
    }),
    { name: 'quiz-session' }
  )
)
