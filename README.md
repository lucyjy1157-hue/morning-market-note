# 아침 시장 노트

한국·미국 주식을 함께 하는 초보 투자자를 위한 개인 브리핑 웹앱이에요. 하루 네 번(07:30 아침 노트, 09:10·12:00 핵심 브리핑, 17:00 장마감 회고) 지표·일정·작년 기록을 엮어 쉽게 풀어 줘요.

> 정보 제공용이며 매수·매도 권유가 아니에요.

배포 주소: https://morning-market-note.vercel.app (Vercel, `main` 브랜치에 푸시하면 자동 배포)

## 바로 실행

```bash
npm install
npm run dev
```

http://localhost:3000 을 열면 돼요. 키가 하나도 없어도 샘플 데이터로 모든 화면이 열리고, 화면 위에 "샘플 데이터" 띠가 보여요. 기록(투자 일기, 수익, 관심 종목, 설정)은 `.data/local-db.json`에 저장돼요.

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` / `npm start` | 배포용 빌드 / 실행 |
| `npm run typecheck` | 타입 검사 |
| `npm run vapid` | 웹 푸시용 VAPID 키 한 쌍 만들기 |

## 휴대폰 홈 화면에 추가

- **아이폰(iOS 16.4 이상)**: 사파리로 배포 주소 열기 → 주소창 왼쪽 ≡ → 공유 → 더 보기(∨) → "홈 화면에 추가"(아래쪽에 공유 버튼이 보이는 버전은 그 버튼부터). 알림은 홈 화면 아이콘으로 연 다음 설정에서 "브리핑 알림 켜기"를 눌러야 켜져요.
- **안드로이드**: 크롬으로 열기 → 오른쪽 위 ⋮ → "홈 화면에 추가"(또는 "앱 설치").
- 푸시는 HTTPS에서만 동작해요. 로컬(`localhost`)에서는 PC 브라우저로만 시험할 수 있어요.

## `.env.local` 에 넣을 키

`.env.example`을 `.env.local`로 복사해서 채워 주세요. `.env*` 파일은 `.gitignore`에 들어 있어요. 넣은 만큼만 실제 데이터로 바뀌고, 나머지는 샘플로 남아요.

### 0. 앱 잠금 — `APP_PASSWORD`
- 배포한 앱은 비밀번호로 잠겨 있어요. Vercel 환경 변수에 **10자 이상**을 직접 정해 넣고 다시 배포하세요. 없거나 짧으면 아무도 들어갈 수 없어요.
- 한 번 열면 그 기기에서는 90일 동안 유지돼요. 비밀번호를 바꾸고 다시 배포하면 모든 기기가 다시 잠겨요.
- 내 컴퓨터(`npm run dev`)에서는 비워 두면 잠금 없이 열려요.
- 한 사람용 잠금이에요. 다른 사람에게 배포할 때는 사용자별 로그인으로 바꿔야 해요.

### 1. 한국투자증권 KIS Open API — `KIS_APP_KEY`, `KIS_APP_SECRET`
1. 한국투자증권 계좌 개설(비대면 가능).
2. KIS Developers(apiportal.koreainvestment.com) 로그인 → "API 신청" → 실전투자 계좌로 신청하면 앱키·앱시크릿이 나와요.
3. **해외주식 시세**: 한국투자증권 앱/홈페이지에서 "해외주식 거래 신청"과 "해외 실시간 시세 이용 신청(미국)"을 해 두세요. 안 하면 미국 종목은 샘플로 남아요.
4. `KIS_ENV`는 비워 두면 실전(`real`), 모의투자 키라면 `mock`.
5. 접근 토큰은 하루 한 번 발급받아 24시간 캐시하고, 호출 간격은 기본 120ms(모의 600ms)로 조절해요(`KIS_MIN_INTERVAL_MS`).

### 2. FRED — `FRED_API_KEY`
fred.stlouisfed.org 회원가입 → My Account → API Keys → "Request API Key". 빅스(VIXCLS), CPI(CPIAUCSL), PPI(PPIFIS), 미국 기준금리(DFEDTARU), 달러 인덱스(DTWEXBGS)를 가져와요.

### 3. Supabase — `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
1. supabase.com 에서 프로젝트 생성.
2. SQL Editor에 `supabase/migrations/20261221000000_init.sql`을 붙여 실행(또는 `supabase db push`).
3. Project Settings → API에서 URL과 `service_role` 키를 복사. **service_role 키는 서버 전용이라 절대 공개하면 안 돼요.**
4. 표 이름은 모두 `mn_`으로 시작해요. 다른 앱과 같은 프로젝트를 나눠 써도 섞이지 않아요(`SUPABASE_TABLE_PREFIX`로 바꿀 수 있음). 지금은 memoter 프로젝트를 함께 써요.
5. 둘 다 없으면 로컬 파일 저장소를 써요. Vercel에 배포할 때는 파일이 유지되지 않으니 Supabase를 꼭 연결해 주세요.

### 4. 웹 푸시 — `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`
`npm run vapid`를 실행하면 키 한 쌍이 나와요. `VAPID_SUBJECT`는 `mailto:본인메일` 형식.

### 5. 카카오톡 나에게 보내기 — `KAKAO_REST_API_KEY`, `KAKAO_CLIENT_SECRET`, `KAKAO_REDIRECT_URI`
1. developers.kakao.com → 내 애플리케이션 → 애플리케이션 추가.
2. 앱 키의 **REST API 키**를 `KAKAO_REST_API_KEY`에.
3. 제품 설정 → 카카오 로그인 → 활성화 ON, Redirect URI에 `http://localhost:3000/api/kakao/callback`(배포 후엔 `https://배포주소/api/kakao/callback`도) 등록. 같은 값을 `KAKAO_REDIRECT_URI`에.
4. 동의항목 → "카카오톡 메시지 전송(talk_message)"을 선택 동의로 설정.
5. 보안 → Client Secret을 켰다면 그 값을 `KAKAO_CLIENT_SECRET`에(안 켰으면 비워 두기).
6. 앱의 설정 → 알림 → "카카오톡 연결하기"를 눌러 로그인·동의.

### 6. 배포용 — `CRON_SECRET`, `APP_URL`
- `CRON_SECRET`: 아무 긴 임의 문자열. Vercel 프로젝트 환경 변수에 넣으면 Vercel Cron이 자동으로 `Authorization: Bearer` 헤더에 실어 보내요.
- `APP_URL`: 배포 주소(알림을 눌렀을 때 열 링크).

## 자동 생성 일정 (vercel.json)

| KST | UTC cron | 내용 |
| --- | --- | --- |
| 평일 07:30 | `30 22 * * 0-4` | 아침 노트 |
| 평일 09:10 | `10 0 * * 1-5` | 핵심 브리핑 1 |
| 평일 12:00 | `0 3 * * 1-5` | 핵심 브리핑 2 |
| 평일 17:00 | `0 8 * * 1-5` | 장마감 회고 + 캘린더 기록 자동 저장 |
| 분기 말 | `0 9 20 3,5,8,11 *` | 섹터 교체 후보 계산 |

한국 휴장일은 KIS 휴장일 API(키가 있을 때) → 내장 목록 순서로 확인해서 건너뛰어요.
**참고**: Vercel Hobby(무료) 요금제는 크론 실행 시각이 최대 1시간까지 늦어질 수 있어요. 정확한 시각이 필요하면 Pro 요금제를 쓰거나 외부 스케줄러로 `/api/cron/brief?slot=0730`을 호출하세요.

## 폴더 구조

- `app/` 화면과 API 라우트
- `components/` 공통 UI(디자인 시스템)
- `lib/sample-data.ts` 샘플 데이터 전부(한 파일)
- `lib/data/` 데이터 어댑터(KIS, FRED) — 소스를 바꿔도 화면 코드는 그대로
- `lib/brief/` 오늘의 한 줄·국면·섹터 유불리 규칙, AI 요약 자리(`summarizer.ts`)
- `lib/store/` 저장소(Supabase / 로컬 파일)
- `supabase/migrations/` DB 스키마
- `design/` 원본 디자인 파일, `docs/PRD.md` 기획서, `docs/screenshots/` 화면 캡처
