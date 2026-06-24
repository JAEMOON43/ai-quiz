import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as pdfjsLib from 'pdfjs-dist'
import { Question, QuizSettings } from '../types'
import { generateQuestionsFromOpenAI } from '../utils/generateQuestions'

// pdfjs worker (Vite asset URL)
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).href

type InputType = 'topic' | 'text' | 'pdf'

async function extractTextFromPdf(file: File, onProgress: (pct: number) => void): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  let fullText = ''
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    const pageText = content.items.map((item) => ('str' in item ? item.str : '')).join(' ')
    fullText += pageText + '\n'
    onProgress(Math.round((i / pdf.numPages) * 100))
  }
  return fullText.trim()
}

export default function CreateQuizSet() {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState('')
  const [inputType, setInputType] = useState<InputType>('topic')
  const [content, setContent] = useState('')
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [extractProgress, setExtractProgress] = useState(0)
  const [settings, setSettings] = useState<QuizSettings>({
    questionCount: 10,
    difficulty: 'medium',
    questionType: 'multiple',
    timerSeconds: 30,
    retryLimit: null,
  })
  const [loading, setLoading] = useState(false)
  const [loadingStep, setLoadingStep] = useState('')
  const [error, setError] = useState('')

  const handlePdfSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.type !== 'application/pdf') { setError('PDF 파일만 업로드 가능합니다.'); return }
    if (file.size > 10 * 1024 * 1024) { setError('파일 크기는 10MB 이하여야 합니다.'); return }
    setPdfFile(file)
    setExtractProgress(0)
    setError('')
  }

  const handleGenerate = async () => {
    if (!title.trim()) { setError('세트 제목을 입력해주세요.'); return }
    if (inputType !== 'pdf' && !content.trim()) { setError('주제 또는 내용을 입력해주세요.'); return }
    if (inputType === 'pdf' && !pdfFile) { setError('PDF 파일을 선택해주세요.'); return }

    setLoading(true)
    setError('')

    try {
      let finalContent = content.trim()

      // 브라우저에서 직접 텍스트 추출 (업로드 없음)
      if (inputType === 'pdf' && pdfFile) {
        setLoadingStep('PDF 텍스트 추출 중...')
        setExtractProgress(0)
        finalContent = await extractTextFromPdf(pdfFile, setExtractProgress)

        if (!finalContent) {
          setError('PDF에서 텍스트를 추출할 수 없습니다. 스캔된 이미지 PDF는 지원하지 않습니다.')
          setLoading(false)
          return
        }
        // 8000자 제한
        if (finalContent.length > 8000) finalContent = finalContent.substring(0, 8000)
      }

      setLoadingStep('AI가 문제를 생성하는 중... (최대 60초)')

      const questions = await generateQuestionsFromOpenAI(finalContent, settings)

      navigate('/admin/review', {
        state: { questions, title: title.trim(), settings },
      })
    } catch (e: unknown) {
      console.error(e)
      const msg = (e as { message?: string })?.message
      setError(msg || '문제 생성에 실패했습니다. 잠시 후 다시 시도해주세요.')
    } finally {
      setLoading(false)
      setLoadingStep('')
    }
  }

  const inputTabs: { key: InputType; label: string; icon: string }[] = [
    { key: 'topic', label: '주제 입력', icon: '✏️' },
    { key: 'text', label: '텍스트', icon: '📝' },
    { key: 'pdf', label: 'PDF', icon: '📄' },
  ]

  return (
    <div className="min-h-screen p-4 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6 pt-4">
        <button onClick={() => navigate('/admin')} className="text-gray-400 hover:text-white">←</button>
        <h1 className="text-xl font-bold">퀴즈 세트 생성</h1>
      </div>

      <div className="space-y-4">
        {/* 세트 제목 */}
        <div className="bg-gray-900 rounded-2xl p-4 border border-gray-800">
          <label className="block text-sm text-gray-400 mb-2">세트 제목 *</label>
          <input
            type="text"
            placeholder="예: 개인정보보호 교육 Quiz"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* 입력 방식 */}
        <div className="bg-gray-900 rounded-2xl p-4 border border-gray-800">
          <label className="block text-sm text-gray-400 mb-3">입력 방식</label>
          <div className="flex gap-2 mb-4">
            {inputTabs.map(({ key, label, icon }) => (
              <button
                key={key}
                onClick={() => { setInputType(key); setError('') }}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors flex flex-col items-center gap-0.5 ${
                  inputType === key ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                }`}
              >
                <span>{icon}</span>
                <span>{label}</span>
              </button>
            ))}
          </div>

          {inputType === 'topic' && (
            <textarea
              placeholder="예: 정보보안 기초, 개인정보 처리 방침, GDPR 핵심 내용"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={3}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 resize-none"
            />
          )}

          {inputType === 'text' && (
            <textarea
              placeholder="학습 자료, 강의 내용, 정책 문서 등을 여기에 붙여넣으세요..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={6}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 resize-none"
            />
          )}

          {inputType === 'pdf' && (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                onChange={handlePdfSelect}
                className="hidden"
              />
              {!pdfFile ? (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full border-2 border-dashed border-gray-700 hover:border-indigo-600 rounded-xl py-10 flex flex-col items-center gap-2 text-gray-500 hover:text-indigo-400 transition-colors"
                >
                  <span className="text-4xl">📄</span>
                  <span className="font-medium">PDF 파일 선택</span>
                  <span className="text-xs">최대 10MB · 텍스트 기반 PDF (스캔 불가)</span>
                </button>
              ) : (
                <div className="bg-gray-800 rounded-xl p-4 flex items-center gap-3">
                  <div className="text-3xl shrink-0">📄</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white truncate">{pdfFile.name}</p>
                    <p className="text-sm text-green-400">
                      ✓ 선택됨 · 업로드 없이 브라우저에서 바로 처리
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setPdfFile(null)
                      setExtractProgress(0)
                      if (fileInputRef.current) fileInputRef.current.value = ''
                    }}
                    className="text-gray-500 hover:text-red-400 text-xl shrink-0 transition-colors"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* 텍스트 추출 진행률 */}
              {loading && loadingStep.includes('PDF') && (
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-gray-400 mb-1">
                    <span>텍스트 추출 중...</span>
                    <span>{extractProgress}%</span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-indigo-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${extractProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 퀴즈 설정 */}
        <div className="bg-gray-900 rounded-2xl p-4 border border-gray-800 space-y-4">
          <h3 className="font-semibold text-sm text-gray-300">퀴즈 설정</h3>

          <div>
            <label className="block text-xs text-gray-400 mb-2">문제 수</label>
            <div className="flex gap-2">
              {[5, 10, 20].map((n) => (
                <button key={n} onClick={() => setSettings((s) => ({ ...s, questionCount: n }))}
                  className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${settings.questionCount === n ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>
                  {n}문제
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-2">난이도</label>
            <div className="flex gap-2">
              {([['easy', '쉬움'], ['medium', '보통'], ['hard', '어려움']] as const).map(([v, label]) => (
                <button key={v} onClick={() => setSettings((s) => ({ ...s, difficulty: v }))}
                  className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${settings.difficulty === v ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-2">타이머 (초/문제)</label>
            <div className="flex gap-2 flex-wrap">
              {[15, 30, 60, 90].map((n) => (
                <button key={n} onClick={() => setSettings((s) => ({ ...s, timerSeconds: n }))}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${settings.timerSeconds === n ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>
                  {n}초
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-2">재도전 허용</label>
            <div className="flex gap-2">
              {([[null, '무제한'], [1, '1회'], [3, '3회']] as [number | null, string][]).map(([v, label]) => (
                <button key={String(v)} onClick={() => setSettings((s) => ({ ...s, retryLimit: v }))}
                  className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${settings.retryLimit === v ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-950 border border-red-800 rounded-xl px-4 py-3 text-red-400 text-sm">
            {error}
          </div>
        )}

        <button
          onClick={handleGenerate}
          disabled={loading}
          className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-700 disabled:text-gray-500 text-white font-bold py-4 rounded-2xl text-lg transition-colors flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <span className="animate-spin inline-block w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
              {loadingStep || 'AI가 문제를 생성하는 중...'}
            </>
          ) : (
            '🤖 AI 문제 생성'
          )}
        </button>
      </div>
    </div>
  )
}
