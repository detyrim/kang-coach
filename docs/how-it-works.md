# How KANG works

[한국어](how-it-works.ko.md) · [Back to the README](../README.md)

KANG collects three kinds of records about my day, keeps track of where each one came from, and lets me ask about them together.

This page describes the private version I use. The public repositories hold parts of it, with made-up data.

## The whole picture

```mermaid
flowchart LR
  W[Watch<br/>sleep, heart rate, workouts] --> DB[(Database)]
  P[Phone<br/>location log] --> PC[Home PC]
  PC --> M[Day map]
  PC -->|day summary<br/>no coordinates| DB
  J[Me<br/>memos and journal] --> L{Lock}
  L --> Q[AI quotes<br/>I confirm]
  Q --> DB
  DB --> D[Dashboard]
  DB --> H[iPhone widget]
  DB --> C[Coach]
  L -->|locked text| C
  C --> A[Answer + evidence]
```

The location log goes to my home PC, not to the app. The app gets a summary without coordinates. The coach gets even less: no coordinates, and no place names from the map.

| Part | Public version |
|---|---|
| Watch data into a local file | [daylog-for-garmin](https://github.com/detyrim/daylog-for-garmin) |
| Repairing subway journeys | [subway-gps-fix](https://github.com/detyrim/subway-gps-fix) |
| Day map on your own computer | [day-map](https://github.com/detyrim/day-map) |
| Widget | [daylog-widget](https://github.com/detyrim/daylog-widget) |
| Timeline, journal rules and coach | [kang-coach](https://github.com/detyrim/kang-coach) |

## One day

This is the made-up day from the demo, told the way the private version handles it.

1. **Morning.** Last night's sleep arrives from the watch. The subway journey to school appears on the timeline.
2. **12:31.** A one-line memo at lunch: my legs still feel heavy. It lands at that minute on the timeline.
3. **15:40 to 16:05.** There is no location data. The timeline says so and leaves the gap open.
4. **18:08.** A 45-minute run. The watch knows how long it was. It doesn't know that I cut it short, or why.
5. **Evening.** I pick the reason for each journey, write the journal and lock it. The coach doesn't read the journal until it is locked.
6. **Afterwards.** I can ask whether to train hard tomorrow. The answer lists the measurements and journal lines given as evidence.

## Things I changed my mind about

**The map said I took a car. I was on the subway.** Underground, the phone kept recording points in the wrong places. I could have averaged the bad points, or accepted blurrier ones. Neither turns a wrong point into a right one. So I asked for a different rule: if the error lasts long enough, and the distance and time fit a rail line, treat it as a subway journey and follow that line. That stretch is drawn as a dotted line, because it is an estimate.

**I built a habit tracker, then hid it.** It had its own tab and daily reminders. I hardly opened the tab. A feature I don't use is just one more thing to maintain.

**A sentence that sounds like me isn't something I wrote.** An AI can sort a journal into neat fields. It can also write things I never said. So here it may only quote. A review of the demo then found the next gap: the check compares letters, so a genuine quote can still end up in the wrong field. I kept the check, wrote down its limit, and left the last step to a person.

**"No workout recorded" doesn't mean I rested.** The Garmin report used to call an empty day a rest day. I might have rested, or I might have left the watch at home. It now says only what it knows.

## Who does what

| Who | Does what |
|---|---|
| Me | Choose the problem, set the rules, use it, decide what goes public |
| Claude Code | Works out the details, writes the code and the tests |
| Codex, a model from a different company | Reviews a clean copy with no real records in it, and can block the release |

The model that wrote the code doesn't get to approve it. The widget's storage code was sent back at least three times before it passed. One reason was a late reply that could write old numbers back after the key had been rejected.

## Some numbers

As of 24 December 2026:

- The private repository has 188 commits, including work in progress. The first is from 3 July 2026.
- Five parts are public.
- None of them contains my real health data, journal or location.
