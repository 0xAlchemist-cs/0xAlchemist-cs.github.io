---
slug: lolping-ai
displayName: lolPing AI
summary: A desktop ping wheel fork with optional AI questions, confirmation
  before screenshot uploads, and Windows shortcuts for websites, apps, and
  minimizing windows.
status: Public source · 0.6.0 in release preparation
---

## Put everyday actions on a desktop ping wheel

lolPing AI builds on [darrenprx/lolPing](https://github.com/darrenprx/lolPing) v0.5.3, originally developed by Danrui Meng. It keeps pings, emotes, and rooms, and adds an AI question card and Windows shortcuts.

Confirming a local wheel selection can open a configured HTTPS page, switch to or launch an app, or minimize desktop windows. The question-mark ping is reserved for AI. These features are opt-in.

## What AI and screenshots send

AI uses a compatible endpoint configured by the user, which can incur service costs. Windows has a local screenshot preview. Questions send text only unless you select and confirm the images going to the configured provider.

The app uses Electron, TypeScript, and React. A C++ helper handles lower-level input and some Windows operations. Start with action sessions, execution, and screenshot snapshot management in the main process.

## Availability at the time of writing

On October 28, 2026, version 0.6.0 was in release preparation and no public installer was available; follow the repository to build from source. Windows 11 x64 has the short­cuts and screenshot questions. macOS and experimental Linux X11 have different features and validation coverage.

The code is MIT-licensed. Riot Games owns the original icons, animations, and sounds; this is not an official Riot product. See the related article and README for source attribution, platform limits, and the recorded demo.
