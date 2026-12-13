---
slug: ielts-workspace-introduction
title: 'IELTS Workspace: Turn Practice Into a Loop You Can Revisit'
description: A local English learning workspace that ties materials, active
  recall, output, and delayed review together, with a visible basis for the
  daily plan.
references:
  - title: Repository and README
    url: https://github.com/0xAlchemist-cs/ielts-workspace/tree/ca2e3b165989e14c0dfab303a3a14dabb1233c86
  - title: Learning memory and supporting evidence
    url: https://github.com/0xAlchemist-cs/ielts-workspace/blob/ca2e3b165989e14c0dfab303a3a14dabb1233c86/src/server/services/learning-memory.ts
  - title: Daily schedule and time allocation
    url: https://github.com/0xAlchemist-cs/ielts-workspace/blob/ca2e3b165989e14c0dfab303a3a14dabb1233c86/src/server/services/planner.ts
  - title: Import and media processing boundaries
    url: https://github.com/0xAlchemist-cs/ielts-workspace/blob/ca2e3b165989e14c0dfab303a3a14dabb1233c86/src/server/services/import-resource.ts
  - title: External AI requests and validation
    url: https://github.com/0xAlchemist-cs/ielts-workspace/blob/ca2e3b165989e14c0dfab303a3a14dabb1233c86/src/lib/ai/providers/openai-compat.ts
  - title: Provider configuration and offline fallback
    url: https://github.com/0xAlchemist-cs/ielts-workspace/blob/ca2e3b165989e14c0dfab303a3a14dabb1233c86/src/lib/ai/index.ts
  - title: Local database initialization
    url: https://github.com/0xAlchemist-cs/ielts-workspace/blob/ca2e3b165989e14c0dfab303a3a14dabb1233c86/src/db/index.ts
---

Understanding a phrase today and producing it yourself tomorrow are different things. If you keep saving new expressions, you also need a chance to retrieve, use, and check them again.

[IELTS Workspace](https://github.com/0xAlchemist-cs/ielts-workspace), called **IELTS Active Learning** in the app, is a local English learning workspace built around that loop. Here is how the learning flow and the engineering behind it fit together.

## Keep different kinds of “I know it” separate

| Stage      | Evidence to look for                           |
| ---------- | ---------------------------------------------- |
| Exposed    | Have I encountered the expression?             |
| Understood | Do I understand it in this context?            |
| Retrieved  | Can I recall it without the source or a hint?  |
| Used       | Can I put it into my own expression?           |
| Retained   | Can I still retrieve and use it after a delay? |

Reading, recall, and writing leave different records, which help locate the current stage. These records reflect the activities and scoring in the app, not official exam results.

## Connect the stages of one practice session

Read or listen to material, try active recall, use the expression in your own output, and check it later. For example, save a phrase with its original sentence, recall it from a cue, use it in a new sentence or essay, then revisit it through another exercise.

- Reading covers passages, expressions, and sentence analysis.
- Listening groups audio clips, listening identification, and shadowing.
- Writing connects planning, writing, feedback, revision, and transfer.
- Review asks learners to try recalling before seeing the answer and feedback.

Home and the practice session read one daily session plan, so the next unfinished task is easier to find. [Session plan](https://github.com/0xAlchemist-cs/ielts-workspace/blob/ca2e3b165989e14c0dfab303a3a14dabb1233c86/src/server/services/session-plan.ts)

## Explain why today’s practice is on the list

Personal Learning Memory reads review history, expression use, and error records. It can pull out recurring mistakes, recent changes, and items that remain unstable. Recognizing an expression yet repeatedly failing to produce it can justify another exercise. Suggestions come with evidence; if there isn’t enough, the slot can stay empty.

The planner uses time available, reviews due, recent failures, and time away to balance new work and review. A backlog or a long break shifts the balance toward recovery. These are explicit scheduling rules linked to records, not a black-box decision about what you should do today.

## Bring your own material

The importer handles PDFs, DOCX, plain text, Markdown, subtitles, images, and audio or video. Extraction, format checks, and image OCR run in a local process. The flow checks type, size, and duplicate content.

Text PDFs can yield text; individual images can go through OCR. A scan without a text layer needs further processing. Audio and video can be saved as resources, but local import leaves them awaiting transcription rather than transcribing them automatically. Those states tell learners what they can do next.

## Local records, optional AI

Next.js, React, TypeScript, and Tailwind power the interface, with Drizzle and local SQLite underneath. Records live in `data/app.db`; the startup command binds to `127.0.0.1` by default.

Without a configured provider, the AI layer returns a deterministic mock. A compatible endpoint can analyze words, sentences, and writing. Responses are checked against a structure and can fall back to mock output on failure. Mock feedback is templated rather than a model judgment; model feedback is itself only practice support.

“Local-first” describes how the app runs and stores records. **With an external AI provider enabled, task content goes to that service.** Costs and handling depend on the provider. A local model endpoint follows its own configured destination.

## Practice can happen outside the app

The workspace links to external reading exercises and AI speaking or listening coaches. It organizes material and the record of learning so feedback can inform a later session. It does not independently deliver every exam, conversation, or assessment; practice metrics and model judgments are separate from official scores.

## Start it and read the implementation

Check the README for environment, dictionaries, and materials. The basic sequence is:

```bash
git clone https://github.com/0xAlchemist-cs/ielts-workspace.git
cd ielts-workspace
npm ci
npm run db:push
npm run db:seed
npm run build
npm run start
```

Choose whether to configure AI in settings after initializing. The production command uses the built app, so source changes require rebuilding. Native SQLite dependencies may need OS-specific preparation.

Do not assume dictionaries, full audio corpora, and personal records ship with the repo; honor third-party license terms. Read `session-plan.ts`, `learning-memory.ts`, `planner.ts`, and `src/lib/ai/` for the visible flow, the interpretation of learning history, scheduling, and interchangeable providers.

The point is to make one practice session useful for planning the next. Whether the loop improves outcomes takes sustained use and independent evaluation. This post describes the public snapshot at `ca2e3b1`.
