# 🧠 AI 퀴즈 — 사내 교육 퀴즈 플랫폼

> GPT-4o가 자동으로 문제를 생성하고, 타이머 기반의 긴장감 있는 환경에서 퀴즈를 진행하는 사내 교육 플랫폼입니다.

---

## 📸 화면 미리보기

### 홈 — 퀴즈 목록 선택

코드 없이도 공개된 퀴즈를 목록에서 바로 선택할 수 있습니다.

![홈 화면 — 퀴즈 목록](docs/screen_home.png)

### 홈 — 코드로 입장

관리자에게 받은 6자리 코드를 입력해 바로 참여할 수 있습니다.

![홈 화면 — 코드 입력](docs/screen_home_code.png)

---

### 관리자 로그인

환경변수로 설정한 비밀번호로 관리자 세션을 시작합니다 (Firebase Auth 미사용 MVP).

![관리자 로그인](docs/screen_admin_login.png)

### 관리자 대시보드

퀴즈 세트 목록, 공개/종료 토글, 리더보드 바로가기를 제공합니다.

![관리자 대시보드](docs/screen_admin_dashboard.png)

---

### 퀴즈 세트 생성 — 주제 / 텍스트 입력

주제 키워드 또는 학습 자료 텍스트를 붙여넣으면 GPT-4o가 자동으로 문제를 생성합니다.

![퀴즈 세트 생성](docs/screen_create_quiz.png)

### 퀴즈 세트 생성 — PDF 업로드

PDF를 브라우저에서 직접 텍스트 추출하여 업로드 없이 빠르게 문제를 생성합니다.

![PDF 업로드](docs/screen_create_pdf.png)

### 문제 검토 & 편집

AI가 생성한 문제를 검토하고, 문제·보기·정답·해설을 직접 수정한 뒤 저장·공개합니다.

![문제 검토](docs/review-questions-success.png)

---

### 닉네임 입력

참여자는 닉네임(2~10자)과 부서(선택)를 입력해 인증 없이 퀴즈에 참여합니다.

![닉네임 입력](docs/nickname-input.png)

### 퀴즈 진행 — 원형 타이머

문제당 카운트다운 타이머가 표시됩니다. 남은 시간에 따라 초록 → 노랑 → 빨강으로 변하며, 10% 이하일 때 진동 애니메이션이 추가됩니다.

![퀴즈 진행](docs/screen_quiz_play.png)

---

## ✨ 주요 기능

| 기능 | 설명 |
|------|------|
| 🤖 AI 문제 자동 생성 | GPT-4o 기반, 주제·텍스트·PDF 3가지 입력 방식 지원 |
| ⏱ 카운트다운 타이머 | 원형 프로그레스 바, 색상 변화, 시간 초과 자동 오답 처리 |
| 🏅 실시간 리더보드 | Firebase onSnapshot 기반 실시간 순위 업데이트 |
| 📄 PDF 고속 처리 | 브라우저 내 텍스트 추출 — 업로드 불필요 |
| 🔑 코드 없이 참여 | 홈에서 퀴즈 목록을 보고 바로 선택 가능 |
| 📱 모바일 우선 설계 | iPhone SE(375px) 이상 지원, 최대 너비 768px 중앙 정렬 |
| 🔐 관리자 인증 | 환경변수 비밀번호 + sessionStorage 세션 플래그 |

---

## 🛠 기술 스택

| 영역 | 기술 |
|------|------|
| 프론트엔드 | React 18 + TypeScript + Vite |
| 스타일링 | Tailwind CSS |
| 상태 관리 | Zustand (persist) |
| 라우팅 | React Router v6 |
| 데이터베이스 | Firebase Firestore |
| AI | OpenAI GPT-4o (프론트엔드 직접 호출) |
| PDF 파싱 | pdfjs-dist (브라우저 내 처리) |

---

## 🚀 시작하기

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경변수 설정

`.env.local` 파일을 생성하고 아래 값을 채워주세요:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=

# 관리자 로그인 비밀번호 (내부망 전용 운영 권장)
VITE_ADMIN_PASSWORD=

# OpenAI API 키 (관리자 전용 기능에만 사용)
VITE_OPENAI_API_KEY=
```

> ⚠️ `.env.local`은 `.gitignore`에 포함되어 있습니다. **절대 Git에 커밋하지 마세요.**

### 3. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 `http://localhost:5173` 접속

### 4. 프로덕션 빌드

```bash
npm run build
```

---

## 🔥 Firebase 설정

### Firestore 규칙 배포

```bash
firebase deploy --only firestore:rules
```

### Firestore 인덱스 배포

```bash
firebase deploy --only firestore:indexes
```

### 호스팅 배포 (전체)

```bash
npm run build
firebase deploy
```

---

## 📁 프로젝트 구조

```
quiz/
├── src/
│   ├── pages/
│   │   ├── Home.tsx             # 홈 (퀴즈 목록 + 코드 입력 탭)
│   │   ├── AdminLogin.tsx       # 관리자 비밀번호 로그인
│   │   ├── AdminDashboard.tsx   # 관리자 대시보드
│   │   ├── CreateQuizSet.tsx    # AI 문제 생성 설정
│   │   ├── ReviewQuestions.tsx  # 문제 검토 & 편집 & 저장
│   │   ├── NicknameInput.tsx    # 닉네임/부서 입력
│   │   ├── QuizPlay.tsx         # 퀴즈 진행 (타이머 포함)
│   │   ├── Results.tsx          # 정오답 + 해설 + 순위
│   │   └── Leaderboard.tsx      # 실시간 리더보드
│   ├── components/
│   │   ├── Timer.tsx            # 원형 카운트다운 타이머
│   │   └── AdminRoute.tsx       # 관리자 전용 라우트 가드
│   ├── store/
│   │   └── useStore.ts          # Zustand 퀴즈 세션 상태 (persist)
│   ├── utils/
│   │   └── generateQuestions.ts # OpenAI 문제 생성 유틸
│   ├── types/
│   │   └── index.ts             # 공통 타입 정의
│   └── firebase.ts              # Firebase 초기화
├── functions/                   # Firebase Cloud Functions (선택적 배포)
│   └── src/index.ts             # generateQuestions, submitQuiz
├── firestore.rules              # Firestore 보안 규칙
├── storage.rules                # Firebase Storage 규칙
├── firebase.json                # Firebase 프로젝트 설정
└── docs/                        # README 스크린샷
```

---

## 👥 사용자 흐름

### 교육담당자 (관리자)

```
관리자 로그인 (/admin/login)
  └─► 대시보드 (/admin)
        └─► 퀴즈 세트 생성 (/admin/create)
              ├─ 주제 / 텍스트 / PDF 입력
              ├─ 문제 수 · 난이도 · 타이머 설정
              └─► AI 문제 생성 → 검토 & 편집 (/admin/review)
                    └─► 저장 & 공개 → 6자리 코드 발급
```

### 임직원 (참여자)

```
홈 (/) — 목록에서 선택 또는 코드 직접 입력
  └─► 닉네임 + 부서 입력 (/quiz/:code)
        └─► 퀴즈 진행 (/play) — 타이머 카운트다운
              └─► 결과 확인 (/results)
                    ├─ 정오답 · 해설 · 순위
                    ├─ 리더보드 (/leaderboard/:setId)
                    └─ 재도전
```

---

## ⏱ 타이머 동작 방식

| 남은 시간 | 색상 | 효과 |
|-----------|------|------|
| > 50% | 🟢 초록 | 없음 |
| 10~50% | 🟡 노랑 | 없음 |
| < 10% | 🔴 빨강 | 테두리 깜빡임 + 진동 |
| 0초 | 🔴 빨강 | "시간 초과!" → 0.5초 후 자동 오답 처리 |

---

## 🔒 보안 참고사항

- **`VITE_OPENAI_API_KEY`** 는 관리자 전용 기능(문제 생성)에만 사용되며, 빌드 번들에 포함됩니다. **사내망(VPN) 환경에서만 운영**하거나, Phase 2에서 Firebase Cloud Functions로 이전하세요.
- **`VITE_ADMIN_PASSWORD`** 도 동일하게 번들에 포함되므로 사내망 전용 운영을 권장합니다.
- Firebase Firestore 규칙은 MVP 기준으로 내부망 운영을 가정합니다. 외부 공개 시 규칙을 강화하세요.

---

## 🗺 로드맵

### Phase 1 — MVP ✅ (현재)
- AI 문제 자동 생성 (주제 / 텍스트 / PDF)
- 타이머 기반 퀴즈 진행
- 실시간 리더보드
- 관리자 비밀번호 인증

### Phase 2 — 기능 완성
- Firebase Authentication 도입 (Email + Custom Claims)
- 문제 편집 고도화 (드래그앤드롭 순서 변경)
- 단답형 문제 유형 추가
- 관리자 대시보드 통계 (오답률, CSV 내보내기)
- QR 코드 공유

### Phase 3 — 고도화
- 부서별 리더보드 필터링
- 문제 재생성 선택 기능
- 접근성 개선 (키보드 탐색, 스크린 리더)
- 퀴즈 활성화 기간 설정

---

*문서 버전: 1.0 | 최종 수정: 2026-06-24*
