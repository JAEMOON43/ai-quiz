import { Question, QuizSettings } from '../types'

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

export async function generateQuestionsFromOpenAI(
  content: string,
  settings: QuizSettings
): Promise<Question[]> {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY
  if (!apiKey) throw new Error('OpenAI API 키가 설정되지 않았습니다.')

  const prompt = `당신은 기업 교육용 퀴즈 문제를 생성하는 전문가입니다.

[입력 내용]
${content}

[요구사항]
- 문제 수: ${settings.questionCount}개
- 난이도: ${difficultyMap[settings.difficulty] || '보통'}
- 유형: ${typeMap[settings.questionType] || '객관식 4지선다'}
- 언어: 한국어

반드시 아래 JSON 형식으로만 응답하세요:
{
  "questions": [
    {
      "order": 1,
      "type": "multiple",
      "question": "문제 내용",
      "options": ["보기1", "보기2", "보기3", "보기4"],
      "answer": "정답(보기 중 하나와 동일한 텍스트)",
      "explanation": "해설 (2-3문장)"
    }
  ]
}

[주의사항]
- 정답이 항상 특정 위치에 오지 않도록 무작위 배치
- 오답 보기는 그럴듯하게 작성
- 해설은 왜 정답인지 명확히 설명`

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 4000,
    }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    const msg = (err as { error?: { message?: string } }).error?.message || `OpenAI 오류 (${res.status})`
    throw new Error(msg)
  }

  const data = await res.json() as { choices: { message: { content: string } }[] }
  const raw = data.choices[0].message.content || ''

  // JSON 블록 추출 (```json ... ``` 혹은 순수 JSON)
  const jsonMatch = raw.match(/```json\s*([\s\S]*?)```/) || raw.match(/```([\s\S]*?)```/)
  const jsonStr = jsonMatch ? jsonMatch[1].trim() : raw.trim()

  let questions: Question[] = []
  try {
    const parsed = JSON.parse(jsonStr)
    if (Array.isArray(parsed)) {
      questions = parsed
    } else {
      // 객체에서 배열 값 탐색
      const arrayValue = Object.values(parsed).find((v) => Array.isArray(v))
      questions = (arrayValue as Question[]) || []
    }
  } catch {
    throw new Error('AI 응답 파싱에 실패했습니다. 다시 시도해주세요.')
  }

  if (!questions.length) throw new Error('문제가 생성되지 않았습니다. 다시 시도해주세요.')

  return questions
}
