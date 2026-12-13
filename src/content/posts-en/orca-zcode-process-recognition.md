---
slug: orca-zcode-process-recognition
title: ZCode Is Running. Why Can’t Orca See It?
description: 'An open-source debugging retrospective: tracing Windows terminal
  reuse to process recognition and distinguishing ZCode’s runtime, launcher, and
  plugin host.'
references:
  - title: 'Original Windows report: initial dispatch and terminal reuse (Issue
      #39016)'
    url: https://github.com/stablyai/orca/issues/39016
  - title: 'ZCode process recognition fix and validation (PR #39078)'
    url: https://github.com/stablyai/orca/pull/39078
  - title: Final merged commit 8d7ed48
    url: https://github.com/stablyai/orca/commit/8d7ed488e166e20fa5ba462eebd2de75ae1f1c46
  - title: 'Separate fix for ZCode’s inline composer (PR #43238)'
    url: https://github.com/stablyai/orca/pull/43238
---

ZCode was running in front of me. The terminal already had an input box. But when I asked Orca to send a task to that terminal, it said there was no recognized agent running there.

I was using [Orca](https://github.com/stablyai/orca) on Windows with the third-party npm client `zcode-app-cli`. There was a second symptom: Orca could start a new ZCode terminal, but the first task never arrived and the dispatch eventually timed out. I recorded both cases in the [original issue](https://github.com/stablyai/orca/issues/39016).

At first, they both looked like “the task won’t go through.” Once I split the paths, the two questions were different: **which process is running, and is it ready to accept a task?**

## Find the step that failed

- **Start a terminal:** the UI opened, but `agent_readiness` timed out. How does Orca decide the composer is ready?
- **Reuse the terminal:** Orca rejected the request before sending it, with `agent_unconfigured`. How does it decide the process is ZCode?

The second result was especially strange. The terminal was usable and Orca’s terminal view even showed a ZCode identity. The stricter reuse check still rejected it. The label shown in the UI and the identity inferred from the process were two separate pieces of evidence.

I took task dispatch out of the equation and tested the recognition step. The old rules recognized the official `@zcode/cli` entrypoint but missed the actual `zcode-app-cli` runtime. That gave me a reason for the reuse failure I could verify without waiting for a model response or another timeout.

## The process name is the same; the role is not

On Windows, these Node programs can all appear as `node.exe`. Orca has to look at script paths and arguments to tell them apart. The relevant process tree looked like this:

```text
bin/zcode.js  ← launcher
└─ vendor/zcode.cjs  ← interactive terminal
   └─ zcode.cjs __zcode-plugin-host
```

The last line is easy to misclassify. The plugin host starts from a ZCode script, but serves plugins in the background. It isn’t the interactive terminal that accepts tasks. Matching more paths was only half the fix: Orca needed to recognize a missing runtime and ignore lookalikes with another role.

## Why the final patch only recognizes the runtime

My first proposal recognized both the launcher and runtime while skipping plugin hosts. Upstream narrowed that down. The [merged patch](https://github.com/stablyai/orca/commit/8d7ed488e166e20fa5ba462eebd2de75ae1f1c46) adds only the `vendor/` location to the existing table. The launcher shares the runtime’s process group; counting both as ZCode would leave Orca unable to reliably attribute the status hook to the right process.

The plugin-host guard stayed. For a ZCode process recognized through its Node entrypoint, an immediately following `__zcode-plugin-host` argument rules it out. That covers both npm distributions rather than putting a special case around the one I used.

The patch reuses Orca’s parser and recognition table: **use the package path to identify the runtime, and the argument to tell when it is acting as a plugin host.**

## What the verification covered

The [merged PR’s test notes](https://github.com/stablyai/orca/pull/39078#testing) record 18 probes, including quoted Windows paths with spaces, installation layouts, plugin hosts for both distributions, and foreground selection in the process tree. Nine failed on the baseline; all 18 passed on the patched branch. They ran on macOS with Windows command-line fixtures. They did not exercise the full dispatch flow on a real Windows installation.

The initial-dispatch readiness timeout wasn’t part of this patch. [A separate upstream PR](https://github.com/stablyai/orca/pull/43238) addressed the distribution’s inline composer. Keeping those checks distinct explains why one machine could report both errors without a single small change fixing the entire flow.

My [PR #39078](https://github.com/stablyai/orca/pull/39078) merged into upstream `main` on **November 27, 2026**. The final commit retained the plugin-host guard I proposed and credits both me and maintainer `nwparker`. AI helped with investigation and documentation; the issue and PR preserve the observations, patch, and test scope.

The habit I want to keep is simple: before increasing a timeout, ask whether you failed to recognize the process or recognized it and never saw it become ready. The first question can be tested with a command line. The second takes you back to real terminal interaction. Once the failure is that specific, the scope of the fix becomes much clearer.
