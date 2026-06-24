export interface QuizSet {
  id: string
  title: string
  description: string
  status: 'draft' | 'active' | 'closed'
  accessCode: string
  settings: QuizSettings
  createdAt: Date
  shareUrl?: string
}

export interface QuizSettings {
  questionCount: number
  difficulty: 'easy' | 'medium' | 'hard'
  questionType: 'multiple' | 'short' | 'mixed'
  timerSeconds: number
  retryLimit: number | null
}

export interface Question {
  id: string
  order: number
  type: 'multiple' | 'short'
  question: string
  options: string[]
  answer: string
  explanation: string
}

export interface Submission {
  id?: string
  nickname: string
  department: string | null
  score: number
  totalQuestions: number
  totalTimeMs: number
  submittedAt: Date
  answers: AnswerRecord[]
}

export interface AnswerRecord {
  questionId: string
  selectedAnswer: string
  isCorrect: boolean
  timeSpentMs: number
}

export interface RankingEntry {
  rank: number
  nickname: string
  department: string | null
  score: number
  totalTimeMs: number
  submittedAt: Date
}

export interface GenerateQuestionsRequest {
  inputType: 'topic' | 'text'
  content: string
  settings: {
    questionCount: number
    difficulty: string
    questionType: string
    language: string
  }
}
