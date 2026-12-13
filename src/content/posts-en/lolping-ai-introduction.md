---
slug: lolping-ai-introduction
title: 'lolPing AI: A Desktop Ping Wheel for AI and Quick Actions'
description: A lolPing fork that adds opt-in AI questions, confirmation before
  screenshot uploads, and desktop shortcuts on Windows.
references:
  - title: Chinese README and usage
    url: https://github.com/0xAlchemist-cs/lolping-ai/blob/30157cea0cc0b17b27e2d06b0fb991799fbcb620/README.zh-CN.md
  - title: Local wheel action sessions
    url: https://github.com/0xAlchemist-cs/lolping-ai/blob/30157cea0cc0b17b27e2d06b0fb991799fbcb620/src/main/wheelActionSession.ts
  - title: Windows quick-action executor
    url: https://github.com/0xAlchemist-cs/lolping-ai/blob/30157cea0cc0b17b27e2d06b0fb991799fbcb620/src/main/quickActionExecutor.ts
  - title: AI question and image submission entrypoint
    url: https://github.com/0xAlchemist-cs/lolping-ai/blob/30157cea0cc0b17b27e2d06b0fb991799fbcb620/src/main/explainWindow.ts
  - title: Screenshot snapshots and expiration
    url: https://github.com/0xAlchemist-cs/lolping-ai/blob/30157cea0cc0b17b27e2d06b0fb991799fbcb620/src/main/visionSnapshot.ts
  - title: Encrypted API key storage
    url: https://github.com/0xAlchemist-cs/lolping-ai/blob/30157cea0cc0b17b27e2d06b0fb991799fbcb620/src/main/aiKeyStore.ts
  - title: Release readiness and test coverage
    url: https://github.com/0xAlchemist-cs/lolping-ai/blob/30157cea0cc0b17b27e2d06b0fb991799fbcb620/docs/release-readiness.md
---

What else could a League of Legends-style ping wheel do if you put it on the desktop?

[lolPing AI](https://github.com/0xAlchemist-cs/lolping-ai) keeps desktop pings and emotes, and adds an optional AI card, questions with screenshots, and Windows shortcuts for websites, programs, and clearing the screen. It derives from [darrenprx/lolPing](https://github.com/darrenprx/lolPing) v0.5.3 by Danrui Meng; the tray and settings still call the app **lolPing**. The repository includes a [roughly 50-second Windows demo](https://github.com/0xAlchemist-cs/lolping-ai/blob/30157cea0cc0b17b27e2d06b0fb991799fbcb620/docs/media/lolping-ai-demo.mp4), captioned in Chinese and edited to cut some waiting time.

## Start with the wheel, then opt into extras

On Windows, hold **Alt**, press the left mouse button, drag toward a sector, then release. Emotes use Ctrl by default. Release at the center, right-click, or press Esc to cancel.

Basic pings need no API key. The AI explanation and Windows actions start off, with no preset bindings. Windows actions attach to ordinary pings:

- **Website:** send a configured HTTPS URL to the default browser.
- **Program:** use the full local `.exe` path, restore and request focus for a suitable window, or launch the program when there is no such window.
- **Clear screen:** minimize desktop windows; repeating the action does not restore them.

Bindings follow the ping when sectors move. Windows foreground activation rules still apply. If focus is denied, the app stops rather than launching another copy. Tray apps and launchers behave differently; free arguments, scripts, files, and folders aren’t supported.

## Turn the question mark into an AI entrypoint

The missing-enemy question mark is reserved for AI, even when the feature is off. With AI enabled and configured, releasing on it opens a question card and streams the answer. Windows also requires the quick-action master switch. Turning that switch off prevents new cards, closes existing ones, and cancels active requests without deleting saved configuration.

The user supplies a compatible chat-completions endpoint, model, and API key. Questions go to that provider and its rates apply. Production packages allow public remote HTTPS endpoints, not local, private, or loopback addresses; this isn’t an out-of-the-box offline model. Electron `safeStorage` encrypts keys in `ai-key.bin` rather than putting plaintext in `settings.json`. If encryption is unavailable, saving the key is refused.

## Preview screenshots locally and confirm what leaves

On Windows, requesting a local preview captures the current screen and identifies a region around the original ping, with monitor context available. The ordinary Ask button still sends only text.

1. Preview the screenshot on the device.
2. Select what to send. The region is selected by default; a full-monitor capture requires a separate choice.
3. Check the destination host and model, then confirm sending the selected images with the question.

Selected JPEGs go to the configured provider, which needs an image-capable model. Check what is visible before sending. Closing the preview or letting the snapshot expire invalidates it; retrying an image request requires another preview and confirmation. The main process checks consent, session, and snapshot state.

## Distinguish local actions from room messages

React handles the UI; Electron and TypeScript maintain settings and dispatch AI and quick actions; a C++ helper supplies low-level input and some Windows window operations.

The main process records the local wheel session and the actual release position, then consumes that confirmation. Settings have an explicit test for a saved and enabled regular binding, even with the master switch off. Settings previews, ordinary hotkey clicks, and room pings don’t execute local actions.

Rooms, emotes, and chat remain. Rooms can connect on LAN and optionally through public Nostr relays. Shortcut URLs, action labels, and executable paths stay on the local device rather than being sent as room messages. The README explains network use for rooms, AI, and updates separately.

## How to try the version described here

As checked on **October 28, 2026**, version **0.6.0** was in release preparation and the public Releases page had no installer. Check the [current releases](https://github.com/0xAlchemist-cs/lolping-ai/releases) and repository instructions for source builds. An upstream lolPing installer does not contain the whole fork feature set.

- **Windows 11 x64:** implements quick actions and screenshot questions. Source builds need Node.js 22.12+, a C++20 toolchain, and Visual Studio’s C++ desktop components.
- **macOS:** Apple silicon and macOS 13+, with accessibility permission; the Windows quick actions are not available.
- **Linux:** experimental x64 X11, with input extensions and a compositor. No Wayland or XWayland support within a Wayland session.

Release records list Windows upgrades and single-display 100%, 150%, and 200% scaling checks as completed. Mixed DPI, multiple monitors, login startup, and long-running stability still needed work. CI builds on three platforms are different evidence from desktop validation; those tests were not rerun for this write-up.

The code is MIT-licensed. Riot Games owns the original icons, animation, and sounds; the code license does not cover those assets. This is not an official Riot Games product. Start with the wheel, or follow the main process, native helper, and snapshot confirmation to see how actions are composed.
