import * as admin from 'firebase-admin'
import * as functions from 'firebase-functions'
import OpenAI from 'openai'
admin.initializeApp()
const db = admin.firestore()

interface Question {
  order: number
  type: 'multiple' | 'short'
  question: string
  options: string[]
  answer: string
  explanation: string
}

interface GenerateRequest {
  inputType: 'topic' | 'text'
  content: string
  title: string
  settings: {
    questionCount: number
    difficulty: string
    questionType: string
    language: string
  }
}

interface SubmitRequest {
  setId: string
  nickname: string
  department: string | null
  answers: { questionId: string; selectedAnswer: string; timeSpentMs: number }[]
}

const difficultyMap: Record<string, string> = {
  easy: '쉬움',
  medium: '보통',
  hard: '어려움',
}

const typeMap: Record<string, string> = {
  multiple: '객관식 4지선다',
  short: '단답형',
  mixed: '혼합(객관식 + 단답형)',
}

export const generateQuestions = functions
  .region('asia-northeast3')
  .runWith({ timeoutSeconds: 120, memory: '512MB' })
  .https.onCall(async (data: GenerateRequest) => {
    const openai = new OpenAI({ apiKey: functions.config().openai.key })

    const extractedContent = data.content
    const { settings } = data
    const prompt = `당신은 기업 교육용 퀴즈 문제를 생성하는 전문가입니다.

[입력 내용]
${extractedContent}

[요구사항]
- 문제 수: ${settings.questionCount}개
- 난이도: ${difficultyMap[settings.difficulty] || '보통'}
- 유형: ${typeMap[settings.questionType] || '객관식 4지선다'}
- 언어: 한국어

[출력 형식] JSON 배열만 출력하세요. 다른 텍스트 없이.
[
  {
    "order": 1,
    "type": "multiple",
    "question": "문제 내용",
    "options": ["보기1", "보기2", "보기3", "보기4"],
    "answer": "정답(보기 중 하나와 동일한 텍스트)",
    "explanation": "해설 (2-3문장)"
  }
]

[주의사항]
- 정답이 항상 특정 위치에 오지 않도록 무작위 배치
- 오답 보기는 그럴듯하게 작성
- 해설은 왜 정답인지 명확히 설명`

    const response = await openai.chat.completions.create({
      model: 'gpt-5.5',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 4000,
      response_format: { type: 'json_object' },
    })

    const raw = response.choices[0].message.content || '{"questions":[]}'
    let questions: Question[]

    try {
      const parsed = JSON.parse(raw)
      questions = Array.isArray(parsed) ? parsed : parsed.questions || []
    } catch {
      throw new functions.https.HttpsError('internal', 'AI 응답 파싱 실패')
    }

    return { questions }
  })

export const submitQuiz = functions
  .region('asia-northeast3')
  .https.onCall(async (data: SubmitRequest) => {
    const { setId, nickname, department, answers } = data

    const questionsSnap = await db
      .collection('quizSets')
      .doc(setId)
      .collection('questions')
      .get()

    const questionMap = new Map<string, { answer: string; explanation: string; correctAnswer: string }>()
    questionsSnap.docs.forEach((d) => {
      const q = d.data()
      questionMap.set(d.id, {
        answer: q.answer,
        explanation: q.explanation,
        correctAnswer: q.answer,
      })
    })

    let score = 0
    const results: { questionId: string; isCorrect: boolean; correctAnswer: string; explanation: string }[] = []
    let totalTimeMs = 0

    for (const ans of answers) {
      const q = questionMap.get(ans.questionId)
      if (!q) continue
      const isCorrect = ans.selectedAnswer.trim().toLowerCase() === q.answer.trim().toLowerCase()
      if (isCorrect) score++
      totalTimeMs += ans.timeSpentMs
      results.push({
        questionId: ans.questionId,
        isCorrect,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
      })
    }

    const submissionRef = await db
      .collection('quizSets')
      .doc(setId)
      .collection('submissions')
      .add({
        nickname,
        department: department || null,
        score,
        totalQuestions: answers.length,
        totalTimeMs,
        submittedAt: admin.firestore.FieldValue.serverTimestamp(),
        answers: answers.map((a) => ({
          ...a,
          isCorrect: results.find((r) => r.questionId === a.questionId)?.isCorrect || false,
        })),
      })

    // Update leaderboard
    const leaderboardRef = db.collection('leaderboards').doc(setId)
    await db.runTransaction(async (tx) => {
      const leaderSnap = await tx.get(leaderboardRef)
      const existing: {
        rank: number
        nickname: string
        department: string | null
        score: number
        totalTimeMs: number
        submittedAt: admin.firestore.Timestamp
      }[] = leaderSnap.exists ? (leaderSnap.data()?.rankings || []) : []

      const filtered = existing.filter((e) => e.nickname !== nickname)
      const newEntry = {
        nickname,
        department: department || null,
        score,
        totalTimeMs,
        submittedAt: admin.firestore.Timestamp.now(),
        rank: 0,
      }
      filtered.push(newEntry)

      filtered.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score
        return a.totalTimeMs - b.totalTimeMs
      })

      const ranked = filtered.slice(0, 50).map((e, i) => ({ ...e, rank: i + 1 }))
      const myRank = ranked.findIndex((e) => e.nickname === nickname) + 1

      tx.set(leaderboardRef, {
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        rankings: ranked,
      })

      return myRank
    })

    const leaderSnap = await leaderboardRef.get()
    const rankings: { nickname: string; rank: number }[] = leaderSnap.data()?.rankings || []
    const myRank = rankings.find((r) => r.nickname === nickname)?.rank || rankings.length

    return {
      submissionId: submissionRef.id,
      score,
      totalQuestions: answers.length,
      totalTimeMs,
      rank: myRank,
      results,
    }
  })
