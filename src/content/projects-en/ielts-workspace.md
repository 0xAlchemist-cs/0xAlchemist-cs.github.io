---
slug: ielts-workspace
displayName: IELTS Workspace
summary: A local-first English learning workspace that connects reading, active
  recall, writing, and delayed review in a traceable practice loop.
status: Public source
---

## From encountering an expression to using it

The app is called IELTS Active Learning. It connects reading, listening, writing, and review while distinguishing exposure, understanding, retrieval, use, and retention. Practice records inform the next task.

Learners can import materials, try closed-book recall, and use expressions in their own output. The plan weighs reviews due, recent mistakes, and time available, with reasons tied to practice history.

## Where to start in the code

The UI uses Next.js and TypeScript. Drizzle stores practice records in local SQLite. The session plan, learning memory, and task allocation under `src/server/services/` show how the pages fit together.

The project includes an offline mock and a configurable AI provider. With an external provider enabled, task content is sent to the configured service. See the related article and README for setup and data boundaries.
