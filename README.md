# KANG — 측정값과 일기를 근거로 답하는 개인 AI 코치

Garmin 측정값과 손글씨 일기를 근거로 답하는 개인 AI 코치 앱입니다.
이 저장소는 공개용 데모입니다. 실제 앱의 화면·코치 로직·데이터 규칙 가운데 공개해도 되는 부분만 옮겼고, **모든 데이터는 지어낸 값**입니다.

> **English summary** — KANG is a personal AI coach that answers from Garmin measurements and a handwritten journal, and always names its evidence. I am not a developer by training: I planned and specified it, and built it with an AI coding agent (Claude Code). I have used the private version daily since June 2026. This public repo runs on fictional sample data only. The Record screen walks through one fictional day: an animated map, moves, workouts and one-line memos on a single timeline, reasons the user picks, a journal lock, and the exact text the coach is allowed to read.

## 왜 만들었나

- 비개발 전공인 제가 Claude Code로 직접 기획하고 만들었습니다.
- 2026년 6월부터 매일 씁니다.

## 역할

**기획·요구사항·데이터 규칙·검증은 제가 했고, 코드는 AI 에이전트(Claude Code)가 작성했습니다.**
저는 무엇을 보여 줄지, 어떤 값을 믿을지, 언제 "모른다"고 말해야 하는지를 정하고, 결과를 시험과 화면으로 확인했습니다.

## 설계 결정 3가지

1. **종합 점수 대신 측정값을 그대로 보여 줍니다.**
   수면 시간·HRV·안정시 심박 같은 원래 값을 보여 줍니다. 화면과 평균에서는 값이 없으면 "—"로 두고, 어제 값이나 추정치로 채우지 않습니다.
   단, CTL/ATL/TSB 계산에서는 활동 기록이 없는 날을 "지구력 훈련 0"으로 셉니다(지수가중평균은 날짜가 이어져야 해서). 그래서 시계를 차지 않은 날도 0으로 들어가 CTL이 실제보다 낮아질 수 있습니다. 아직 고치지 않은 한계입니다.
2. **데이터마다 출처 등급(tier)을 붙입니다.**
   tier 3 = 센서(Garmin), tier 2 = 인간 확정(본인이 확인하고 잠근 일기).
   센서 부하와 주관 부하(RPE)는 한 숫자로 합치지 않습니다. 코드가 합치려 하면 오류를 냅니다(`assertSameSource`).
3. **코치 답변은 근거를 밝힙니다.**
   답 끝에 어떤 측정값·어떤 일기를 썼는지 적습니다. 측정 사실과 "코치 의견"을 나눠 말합니다.
   실제 앱에서는 LLM이 [오늘 상태] 블록(`buildCoachContext`)과 규칙(`COACH_RULES`)을 받아 답합니다. 공개 데모의 `demoReply`는 같은 예시 데이터와 그 계산값(예: 지난 6일 HRV 평균)으로 정해진 규칙에 따라 답합니다. 자기 xAI 키를 넣으면 공개 데모도 Grok이 같은 블록과 규칙으로 답합니다(아래 「Grok으로 돌리기」).

## 화면

아래 화면은 예시 데이터로 만든 화면 예시입니다. 데모를 실행하면 같은 구성이 뜨고, 일부 숫자(CTL·TSB 등)는 조금 다릅니다.
측정값·훈련 화면의 "RPE 기록 시작하면 활성화"는 실제 앱 문구입니다. 공개 데모는 RPE 입력을 지원하지 않습니다.

| 대시보드 | 측정값·훈련 | 코치 |
|---|---|---|
| ![대시보드](docs/screens/1-dashboard.png) | ![측정값과 훈련](docs/screens/2-training.png) | ![코치](docs/screens/3-coach.png) |

## 하루가 기록이 되는 순서 (Record 화면)

2026년 12월에 하루를 시간 순서로 모아 보는 기능을 더했습니다. `npm run dev` 뒤 Record 화면에서 지어낸 하루로 직접 눌러 볼 수 있습니다.

![지어낸 하루가 지도 위에서 재생되는 모습](docs/screens/day-map.gif)

| 하루 시간표 | 한 줄 메모와 일기 | 코치가 읽는 것 |
|---|---|---|
| ![하루 시간표](docs/screens/4-timeline.png) | ![한 줄 메모와 일기](docs/screens/5-memo.png) | ![코치가 읽는 것](docs/screens/6-coach-reads.png) |

```mermaid
flowchart LR
  A[이동·운동<br/>자동으로 모임] --> T[하루 시간표]
  M[한 줄 메모] --> T
  T --> Q[이동 이유 후보<br/>본인이 고름]
  Q --> L[일기 잠금]
  L --> K[코치가 읽음]
```

1. **자동으로 모임** — 머문 곳, 이동, 운동이 시간 순서로 놓입니다. 같은 하루를 지도에서 재생해 볼 수 있습니다. 위치 기록이 없는 시간은 추측하지 않고 "위치 기록 없음"으로 둡니다.
2. **한 줄 메모** — 그때 떠오른 한 줄을 남기면 시간표의 그 시각에 들어갑니다.
3. **이유 고르기** — 왜 옮겼는지 규칙이 후보를 냅니다. 후보마다 근거(운동 기록·메모·장소 이름)를 붙이고, 본인이 골라야 기록이 됩니다.
4. **일기 잠금** — 일기를 잠그기 전에는 코치가 그날을 읽지 않습니다. 잠근 뒤에 들어온 메모는 화면에만 보입니다.
5. **코치가 읽음** — 코치에게 넘기는 글을 화면에 그대로 보여 줍니다. 이동은 수단·시간·고른 이유만 넘기고 장소 이름은 넘기지 않습니다. 메모와 일기는 쓴 그대로 넘깁니다.

데모에서 입력한 글은 브라우저 안에만 있고, 저장하거나 보내지 않습니다. 새로 열면 처음으로 돌아갑니다. Coach 화면의 답변에는 이 하루가 연결되어 있지 않습니다. 

지도의 길은 인하대 주변의 실제 길이고, 경로·시각·머문 곳은 모두 지어낸 값입니다. 집은 일부러 지도 밖에 두었습니다. 실제 앱의 위치 수집과 지도 서버는 넣지 않았습니다.

## 구조

```mermaid
flowchart LR
  G[Garmin 시계] --> S[수집 스크립트]
  S --> DB[(Supabase)]
  DB --> D[대시보드]
  P[손글씨 일기 사진] --> R[AI 판독]
  R --> C{본인 확인·잠금}
  C -->|tier 2 기록| DB
  DB --> K[코치 AI]
  K --> A[답변 + 근거]
```

- 실제 앱: 수집 스크립트가 Garmin 값을 Supabase에 저장합니다. 일기 사진은 AI가 읽고, 본인이 확인·잠근 값만 기록이 됩니다. 코치는 Claude API로 답합니다.
- 이 공개 데모: Supabase 대신 `data/sample/days.json`(지어낸 값)을 읽습니다. 코치는 기본으로 API 키 없이 도는 규칙 기반 데모(`demoReply`)이고, xAI 키를 넣으면 Grok이 답합니다. 일기 사진 판독과 RPE 입력(주관 부하 계산)은 넣지 않았습니다(데모 미지원).

## 코드 안내

| 파일 | 내용 |
|---|---|
| `lib/domain/training-metrics.ts` | 훈련 부하 합, 지구력 CTL/ATL/TSB(지수가중평균, 90일 웜업), 주관 부하(sRPE) |
| `lib/domain/tier.ts` | 출처 등급, 센서·주관 값 섞기 방지 |
| `lib/domain/metrics.ts` | 기간 요약(결측일은 평균에서 빼고 따로 셈), 최근 확정 밤 |
| `lib/domain/coach.ts` | 코치 규칙, [오늘 상태] 블록 만들기, 데모 답변 |
| `lib/domain/daylog.ts` | 하루 시간표, 이동 이유 후보, 코치에게 넘기는 글 만들기 |
| `components/DayDemo.tsx` | Record 화면(메모 남기기, 이유 고르기, 일기 잠금) |
| `lib/domain/daymap.ts` · `components/DayMap.tsx` | 하루 지도와 재생. 기록이 없는 시간에는 점을 찍지 않음 |
| `data/sample/day.json` · `map.json` | 지어낸 하루와 이동 경로 |
| `scripts/make-map.mjs` | OpenStreetMap 길 위에 지어낸 경로 만들기 |
| `lib/server/grok.ts` | xAI Responses API 호출(키가 있을 때만), 실패하면 데모 답변으로 돌아가기 |
| `app/` | 화면 3개(Coach·Dashboard·Record)와 `/api/coach` |
| `scripts/make-sample.mjs` | 지어낸 예시 데이터 만들기(고정 시드) |

## 기술

- Next.js 16 (App Router) · React 19 · TypeScript
- Vitest (시험)
- 실제 앱에서만: Supabase(데이터베이스·로그인), Claude API(코치·일기 판독), Garmin 수집 스크립트(Python)

## 실행 방법

Node.js 20.19.0 이상의 20.x, 또는 22.12.0 이상이 필요합니다.

```bash
cp .env.example .env.local   # 키가 없어도 됩니다. 예시 데이터만 씁니다.
npm install
npm run dev                  # http://localhost:3000
npm test                     # 시험
```

예시 데이터를 다시 만들려면 `npm run sample`을 실행합니다.

## Grok으로 돌리기 (선택)

키가 없으면 코치는 규칙 기반 데모로 답합니다. 자기 xAI 키가 있으면 같은 [오늘 상태] 블록과 규칙으로 Grok이 답합니다.

1. https://console.x.ai 에서 API 키를 만듭니다(유료, 쓴 만큼 냅니다).
2. `.env.example`을 `.env.local`로 복사하고, xAI 키 칸에 키를 넣습니다. 모델을 바꾸려면 모델 칸에 모델 이름(예: `grok-4.7`)을 넣습니다. 비우면 `grok-4.3`을 씁니다.
3. `npm run dev`를 다시 시작하고 코치 화면에서 묻습니다. 답 위에 "Grok 답변" 표시가 뜹니다. 호출이 실패하면(오류·20초 시간 초과) "데모 답변" 표시와 함께 규칙 기반 답이 나옵니다.

- 키는 서버에서만 읽습니다. 브라우저로 보내지 않습니다.
- 주의: 키를 넣은 채로 공개 주소에 배포하면 누구나 내 키로 질문할 수 있습니다(요금은 내가 냅니다). 키는 내 컴퓨터에서만 쓰세요.
- 요청에 `store: false`를 넣어 xAI 쪽 답 저장(기본 30일)을 끕니다.
- 근거 줄은 모델에게 준 측정값·일기 목록입니다.

> **English summary — Run with Grok (optional).** Without a key, the coach answers with fixed rules. (1) Create an API key at https://console.x.ai (paid, pay-as-you-go). (2) Copy `.env.example` to `.env.local` and fill in the xAI key field; optionally set the model field (default `grok-4.3`). (3) Restart `npm run dev` and ask the coach. Answers show a "Grok 답변" badge; if the call fails or takes over 20 s, you get the rule-based answer with a "데모 답변" (demo) badge. The key is read on the server only, and requests are sent with `store: false`. Do not deploy publicly with your key set: anyone could then spend it.

## 공개하지 않은 것

실제 측정값·일기·메모·사진, 이동 기록과 장소, 데이터베이스 주소와 키, 개인용 코치 프롬프트, 수집 스크립트는 넣지 않았습니다.

## 라이선스

MIT — [LICENSE](LICENSE)

`data/sample/map.json`의 바탕 지도는 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 자료이며 [ODbL](https://opendatacommons.org/licenses/odbl/)을 따릅니다.

저장소: https://github.com/detyrim/kang-coach
