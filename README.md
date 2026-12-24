<div align="center">

# kang-coach

**측정값과 일기를 근거로 답하고, 없는 것은 없다고 말하는 개인 AI 코치.**

<p>
  <img src="https://img.shields.io/badge/Next.js-16-63702f?style=flat-square&labelColor=2e3320" alt="Next.js 16">
  <img src="https://img.shields.io/badge/API_키-없어도_됨-63702f?style=flat-square&labelColor=2e3320" alt="API 키 없어도 됨">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-63702f?style=flat-square&labelColor=2e3320" alt="MIT"></a>
</p>

<img src="docs/screens/day-map.gif" width="560" alt="지어낸 하루가 지도 위에서 재생되는 모습">

<sub><a href="#바로-해-보기">바로 해 보기</a> · <a href="#이럴-때-쓴다">이럴 때 쓴다</a> · <a href="#왜-만들었나">왜 만들었나</a> · <a href="#정한-규칙">정한 규칙</a> · <a href="#하루가-기록이-되는-순서">하루가 기록이 되는 순서</a> · <a href="#일기가-기록이-되는-과정">일기가 기록이 되는 과정</a> · <a href="#한계">한계</a></sub>

</div>

> **English summary.** KANG is a personal AI coach that answers from Garmin measurements and a journal, and lists its main evidence. I have used the private version daily since June 2026. This public repo is a demo that runs on fictional data only. The Record screen walks through one fictional day: a map, moves, workouts and one-line memos on a single timeline, a journal lock, and the exact text the coach is allowed to read. The journal screen shows how an AI may handle a locked journal: it can only quote, a quote that does not match the text letter for letter is dropped, and nothing the AI picks becomes a record until a person confirms it. I planned it, set the data rules and checked the results; the code was written by an AI coding agent (Claude Code).

## 바로 해 보기

```bash
git clone https://github.com/detyrim/kang-coach.git
cd kang-coach
npm install
npm run dev      # http://localhost:3000
npm test         # 시험
```

Node.js 20.19.0 이상의 20.x, 또는 22.12.0 이상이 필요하다. API 키도 계정도 필요 없다. Record 화면부터 눌러 보면 된다.

## 이럴 때 쓴다

이 저장소는 그대로 가져다 쓰는 앱이 아니라 데모다. 비슷한 것을 만들려는 사람이 규칙과 화면을 가져가면 된다.

| 이런 것이 고민이라면 | 여기를 보면 된다 |
|---|---|
| AI가 내 기록에 없는 말을 지어낸다 | 원문과 글자까지 같은 인용만 남긴다 — `lib/domain/journal.ts` |
| AI의 짐작과 내가 정한 것이 섞인다 | 사람이 확인한 것만 기록이 된다 — `lib/domain/journal.ts` |
| AI에게 무엇이 넘어가는지 모르겠다 | 넘기는 글을 화면에 그대로 보여 준다 — `lib/domain/daylog.ts` |
| 점수 하나로 뭉뚱그린 건강 앱이 답답하다 | 원래 값을 보여 주고, 화면과 평균에서 빠진 값은 비워 둔다 — `lib/domain/metrics.ts` |

## 왜 만들었나

나는 시계로 몸을 재고 일기로 하루를 적는다. 그런데 둘은 따로 있었다. 숫자는 왜 그런지를 말해 주지 않고, 일기는 다시 펴 보지 않으면 쌓이기만 한다.

그렇다면 어떻게 해야 할까? 둘을 함께 읽고 답하는 코치가 있으면 된다. 다만 코치가 지어낸 말을 하면 기록은 오히려 나를 속인다. 그래서 무엇을 물어볼 수 있는지보다 무엇을 근거로 답하는지를 먼저 정했다.

나는 이 앱을 2026년 6월부터 매일 쓴다. **기획과 데이터 규칙, 결과 확인은 내가 했고, 코드는 AI 에이전트(Claude Code)가 썼다.**

## 정한 규칙

| 규칙 | 까닭 |
|---|---|
| 종합 점수를 새로 만들지 않는다 | 수면 시간, HRV, 안정시 심박 같은 원래 값을 봐야 무엇이 달라졌는지 안다 |
| 화면과 평균에서 빠진 값은 채우지 않는다 | 어제 값이나 추정치로 채우면 없는 날이 있었던 날이 된다 |
| 값마다 출처 등급을 붙인다 | tier 3은 센서(Garmin), tier 2는 본인이 확정한 기록이다 |
| 센서 부하와 주관 부하(RPE)를 합치지 않는다 | 서로 다른 것을 잰 값이다. 합치려 하면 코드가 오류를 낸다(`assertSameSource`) |
| 코치는 근거를 밝힌다 | 답 끝에 근거로 쓸 수 있는 측정값과 일기를 적고, 측정 사실과 "코치 의견"을 나눈다 |

| 대시보드 | 측정값·훈련 | 코치 |
|---|---|---|
| ![대시보드](docs/screens/1-dashboard.png) | ![측정값과 훈련](docs/screens/2-training.png) | ![코치](docs/screens/3-coach.png) |

화면은 예시 데이터로 만들었다. 데모를 실행하면 같은 구성이 뜨고, 일부 숫자(CTL·TSB 등)는 조금 다르다.

## 하루가 기록이 되는 순서

Record 화면에서 지어낸 하루로 직접 눌러 볼 수 있다.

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

1. **자동으로 모인다.** 머문 곳, 이동, 운동이 시간 순서로 놓인다. 위치 기록이 없는 시간은 짐작하지 않고 "위치 기록 없음"으로 둔다.
2. **한 줄 메모를 남긴다.** 그때 떠오른 한 줄이 시간표의 그 시각에 들어간다.
3. **이유를 고른다.** 왜 움직였는지 규칙이 후보와 근거를 내고, 본인이 골라야 기록이 된다.
4. **일기를 잠근다.** 잠그기 전에는 코치가 그날을 읽지 않는다. 잠근 뒤에 들어온 메모는 화면에만 보인다.
5. **코치가 읽는다.** 이동은 수단, 시간, 고른 이유만 넘기고 장소 이름은 넘기지 않는다. 메모와 일기는 쓴 그대로 넘긴다(직접 쓴 장소 이름은 그대로 간다).

## 일기가 기록이 되는 과정

Record 화면의 일기 아래에 있는 링크를 누르면 나온다(`/record/journal`).

| 잠근 원문 | AI가 따온 글 | 기록이 된 것 |
|---|---|---|
| ![칠한 곳이 AI가 따온 글인 잠근 원문](docs/screens/7-journal-origin.png) | ![AI가 따온 글을 눌러 확인하는 화면](docs/screens/8-journal-quotes.png) | ![버린 글과 사람이 확정한 기록](docs/screens/9-journal-record.png) |

먼저 기록이란 무엇인지부터 정해야 했다. 나는 내가 쓴 말이 기록이고, AI가 다듬은 말은 기록이 아니라고 생각한다. 그래서 AI가 할 수 있는 일을 좁혔다.

| 규칙 | 까닭 |
|---|---|
| 잠근 원문은 바꾸지 않는다 | 나중에 고칠 수 있으면 그날의 기록이 아니다 |
| AI는 원문에서 따오기만 한다 | 한 글자라도 다르면 버린다. 비슷하게 고쳐 주지 않는다 |
| 감사 칸은 AI에 보내지 않는다 | 정리할 글이 아니라 남겨 둘 글이다 |
| 기분도 적힌 글에서만 따온다 | 글의 분위기로 지어낸 말은 원문에 없으니 버려진다 |
| 「결정:」으로 시작하는 줄은 AI 없이 뽑는다 | 정해진 모양이면 규칙으로 충분하다 |
| 사람이 확인하기 전에는 "자동 · 미검토"다 | 코드는 글자가 같은지만 본다. 칸이 맞는지, 잘라 와서 뜻이 바뀌지 않았는지는 사람이 본다 |

데모에서 AI의 답은 미리 적어 둔 것이고, 일부러 틀린 글을 섞었다. 일기를 고친 뒤 잠그면 원문과 달라진 인용이 버려지는 것을 볼 수 있다.

## 구조

```mermaid
flowchart LR
  G[Garmin 시계] --> S[수집 스크립트]
  S --> DB[(Supabase)]
  DB --> D[대시보드]
  P[일기] --> R[AI가 읽음]
  R --> C{본인 확인}
  C -->|tier 2 기록| DB
  DB --> K[코치 AI]
  K --> A[답변 + 근거]
```

실제 앱은 측정값과 일기를 Supabase에 두고 Claude API로 답한다. 이 데모는 데이터베이스 대신 `data/sample/`의 지어낸 값을 읽고, 정해진 규칙(`demoReply`)으로 답한다.

| 파일 | 내용 |
|---|---|
| `lib/domain/journal.ts` | 일기에서 따온 글 검사, 「결정:」 줄, 확정한 기록 |
| `lib/domain/daylog.ts` | 하루 시간표, 이동 이유 후보, 코치에게 넘기는 글 |
| `lib/domain/coach.ts` | 코치 규칙, [오늘 상태] 블록, 데모 답변 |
| `lib/domain/training-metrics.ts` | 훈련 부하 합, 지구력 CTL/ATL/TSB, 주관 부하(sRPE) |
| `lib/domain/metrics.ts` · `tier.ts` | 기간 요약(결측일은 빼고 따로 셈), 출처 등급 |
| `lib/domain/daymap.ts` | 하루 지도와 재생 |
| `lib/server/grok.ts` | xAI 호출(키가 있을 때만) |
| `scripts/` | `npm run sample`은 `days.json`만 만든다. 지도(`map.json`)는 OpenStreetMap에서 받은 파일을 `make-map.mjs`에 넣어 만든다 |

## Grok으로 돌리기 (선택)

키가 없으면 코치는 규칙 기반 데모로 답한다. 자기 xAI 키가 있으면 같은 [오늘 상태] 블록과 규칙으로 Grok이 답한다.

1. https://console.x.ai 에서 API 키를 만든다(유료, 쓴 만큼 낸다).
2. `.env.example`을 `.env.local`로 복사하고, xAI 키 칸에 키를 넣는다. 모델을 바꾸려면 모델 칸에 모델 이름(예: `grok-4.7`)을 넣는다. 비우면 `grok-4.3`을 쓴다.
3. `npm run dev`를 다시 시작하고 코치 화면에서 묻는다. 답 위에 "Grok 답변" 표시가 뜬다. 호출이 실패하면(오류·20초 시간 초과) "데모 답변" 표시와 함께 규칙 기반 답이 나온다.

- 키는 서버에서만 읽는다. 브라우저로 보내지 않는다.
- 키를 넣은 채로 공개 주소에 배포하면 누구나 내 키로 질문할 수 있다(요금은 내가 낸다). 키는 내 컴퓨터에서만 쓰는 것이 맞다.
- 요청에 `store: false`를 넣어 xAI 쪽 답 저장(기본 30일)을 끈다.
- 근거 줄은 모델에게 준 자료 가운데 주요 측정값과 일기다. 걸음, 스트레스, CTL처럼 넘기기만 하고 줄에 적지 않는 값도 있다. 모델이 답에 실제로 무엇을 썼는지는 검사하지 않는다.

> **English — Run with Grok (optional).** Without a key, the coach answers with fixed rules. (1) Create an API key at https://console.x.ai (paid, pay-as-you-go). (2) Copy `.env.example` to `.env.local` and fill in the xAI key field; optionally set the model field (default `grok-4.3`). (3) Restart `npm run dev` and ask the coach. Answers show a "Grok 답변" badge; if the call fails or takes over 20 s, you get the rule-based answer with a "데모 답변" (demo) badge. The key is read on the server only, and requests are sent with `store: false`. Do not deploy publicly with your key set: anyone could then spend it.

## 한계

- 하루 화면과 일기 화면은 Coach 화면의 답변에 이어져 있지 않다. 두 화면에 입력한 글은 브라우저 안에만 있고, 새로 열면 처음으로 돌아간다.
- CTL/ATL/TSB는 활동 기록이 없는 날을 "지구력 훈련 0"으로 센다. 운동은 있는데 부하를 모르면 아는 값만 더하고, 하나도 모르면 역시 0이 된다. 그래서 실제보다 낮아질 수 있다. 아직 고치지 못했다.
- 일기 사진 판독, RPE 입력, 위치 수집, 지도 서버는 넣지 않았다. "RPE 기록 시작하면 활성화"는 실제 앱의 문구다.
- 지도의 길은 인하대 주변의 실제 길이고, 경로와 시각과 머문 곳은 모두 지어낸 값이다.

실제 측정값, 일기, 메모, 사진, 이동 기록, 데이터베이스 주소와 키, 개인용 코치 프롬프트, 수집 스크립트는 넣지 않았다.

## 함께 보기

기록을 모으기만 하지 않고 다시 꺼내 쓰려고 만든 것들이다.

| 저장소 | 하는 일 |
|---|---|
| [daylog-for-garmin](https://github.com/detyrim/daylog-for-garmin) | 가민 기록을 공식 통로로 쌓고 한 장으로 본다 |
| [subway-gps-fix](https://github.com/detyrim/subway-gps-fix) | 지하철 구간의 GPS를 노선대로 잇는다 |
| [day-map](https://github.com/detyrim/day-map) | 하루 이동을 내 컴퓨터에서 지도로 본다 |
| [daylog-widget](https://github.com/detyrim/daylog-widget) | 내 숫자를 아이폰 홈 화면에서 본다 |

## 라이선스

MIT — [LICENSE](LICENSE). `data/sample/map.json`의 바탕 지도는 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 자료이며 [ODbL](https://opendatacommons.org/licenses/odbl/)을 따른다.
