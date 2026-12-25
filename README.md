# kang-coach

KANG is a personal AI coach. It answers from my watch data and my journal, and lists its evidence under the answer.

[한국어](README.ko.md) · [How KANG works](docs/how-it-works.md)

<img src="docs/screens/en/day-map.gif" width="560" alt="A made-up day replayed on a map">

My watch can tell me that I slept badly. It can't tell me why. My journal often can, but only if I go back and read it. KANG puts the two side by side so I can ask about them.

I started it at the end of June 2026, and I still use it and change it. My version holds my own records, so it stays private. This repository is a demo with the same rules and similar screens. Every record in it is made up.

## Try it

**[Open the demo in your browser](https://detyrim.github.io/kang-coach/)**. There's nothing to install. Start with the **Record** tab. The link at the top right switches to Korean.

The web demo has no server and no AI model behind it. The coach answers with fixed rules inside your browser, and what you type isn't sent anywhere.

To run it on your own computer, you need Node.js 20.19 or later in the 20.x series, or 22.12 or later. You don't need an account or an API key.

```bash
git clone https://github.com/detyrim/kang-coach.git
cd kang-coach
npm install
npm run dev
```

Open http://localhost:3000 and start with the **Record** tab. The screens are in English. The button at the top right switches to Korean.

To run the tests:

```bash
npm test
```

## What to look at

**Record** walks through one made-up day. Places, journeys, a run and two short memos sit on one timeline. You pick the reason for each journey, lock the journal, then read the exact text the coach would get. A memo added after the lock stays on the timeline, but the coach doesn't get it.

| The day | Memos and journal | What the coach reads |
|---|---|---|
| ![Timeline of a made-up day](docs/screens/en/4-timeline.png) | ![Memos and the journal](docs/screens/en/5-memo.png) | ![The text the coach reads](docs/screens/en/6-coach-reads.png) |

**The journal page**, linked from below the journal in Record, shows what an AI may do with a locked journal. It can only quote. A quote that differs by one letter is dropped, and nothing the AI picks becomes a record until you confirm it. The gratitude section is never sent to the AI at all.

| Locked text | What the AI quoted | What became a record |
|---|---|---|
| ![Locked journal with the quotes highlighted](docs/screens/en/7-journal-origin.png) | ![Quotes waiting to be confirmed](docs/screens/en/8-journal-quotes.png) | ![Dropped quotes and the confirmed record](docs/screens/en/9-journal-record.png) |

**Dashboard** and **Coach** show the measurements, and a sample answer with its evidence listed underneath.

| Dashboard | Training | Coach |
|---|---|---|
| ![Dashboard](docs/screens/en/1-dashboard.png) | ![Training](docs/screens/en/2-training.png) | ![Coach answer with evidence](docs/screens/en/3-coach.png) |

## The rules

I first decided what evidence the coach could use. Then I decided what questions it could answer.

| Rule | Why |
|---|---|
| No combined score | One number hides what changed. I want to see sleep, HRV and resting heart rate as they are |
| A missing measurement stays missing | If yesterday's value fills the gap, a day with no record looks like a day with one |
| Every value says where it came from | Tier 3 is the watch. Tier 2 is something I confirmed myself |
| Watch load and how hard it felt are never added together | They measure different things. The code throws an error if you try (`assertSameSource`) |
| The AI quotes my journal and doesn't rewrite it | What I wrote is the record. A polished version isn't |
| The coach never gets place names from the map | It gets how I travelled, for how long, and the reason I picked. A place I typed in a memo or the journal does go through |

## Where things are

| File | What it does |
|---|---|
| `lib/domain/journal.ts` | Checks the AI's quotes, reads "Decision:" lines, builds the confirmed record |
| `lib/domain/daylog.ts` | The timeline, suggested reasons for a journey, the text the coach gets |
| `lib/domain/coach.ts` | The coach's rules, the daily status block, the demo answer |
| `lib/domain/training-metrics.ts` | Training load, CTL/ATL/TSB, session RPE |
| `lib/domain/metrics.ts`, `lib/domain/tier.ts` | Averages that skip missing days, source tiers |
| `lib/domain/daymap.ts` | The map and its replay |
| `lib/server/grok.ts` | The call to xAI, only when a key is set |
| `scripts/` | `npm run sample` makes `days.json`. `npm run build:demo` builds the web demo into `out/`. `make-map.mjs` makes `map.json` from an OpenStreetMap download |

## Use a real model (optional)

Without a key, the coach answers with fixed rules. With an xAI key, Grok answers from a summary of the same sample data. The rule-based answer also compares today with the last six days; Grok isn't given that average.

1. Create a key at https://console.x.ai. You pay for what you use.
2. Copy `.env.example` to `.env.local` and fill in the xAI key. The model is optional and defaults to `grok-4.3`.
3. Restart `npm run dev` and ask something. The answer is marked "Grok's answer". If the call fails or takes more than 20 seconds, you get the rule-based answer instead, marked "Demo answer".

The key is only read on the server, and requests are sent with `store: false`. Don't deploy this to a public address with your key set: anyone could spend your money.

## Limitations

- The Record and journal pages aren't connected to the Coach page. What you type stays in the browser and is gone when you reload or switch language.
- The AI replies on the journal page are written in advance, with deliberate mistakes.
- The rule-based answer only says it has no measurements when today's sensor record is missing. If just one value is missing, it leaves that value out and still gives advice.
- The quote check compares letters, not meaning. A quote in the wrong field, or one cut short until it says something else, still passes. That's why a person has to confirm it.
- With a real model, the evidence list shows the main values the model was given. It doesn't prove which ones it used.
- CTL/ATL/TSB count a day with no activity as zero. If some workouts have no load value, only the known ones are added; if none do, the day counts as zero. The result can be too low. I haven't fixed this yet.
- Reading photos of a journal, RPE input, location collection and the map server aren't included.
- The streets on the map are real streets around Inha University in Incheon. The route, times and stops are made up.

## How it was made

I chose the problem, set the rules and checked the results. The code was written by an AI coding agent (Claude Code). [How KANG works](docs/how-it-works.md) covers the rest, including what I changed my mind about.

## Related projects

- [daylog-for-garmin](https://github.com/detyrim/daylog-for-garmin) keeps your Garmin data in one local file, using the official API.
- [subway-gps-fix](https://github.com/detyrim/subway-gps-fix) redraws subway journeys along the rail line.
- [day-map](https://github.com/detyrim/day-map) shows one day on a map, on your own computer.
- [daylog-widget](https://github.com/detyrim/daylog-widget) puts your own numbers on the iPhone home screen.

## Licence

MIT, see [LICENSE](LICENSE). The base map in `data/sample/map.json` is © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [ODbL](https://opendatacommons.org/licenses/odbl/).
