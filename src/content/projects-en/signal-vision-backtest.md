---
slug: signal-vision-backtest
displayName: Signal Vision Backtest
summary: A research tool that turns channel messages and charts into structured
  signals, then replays them under explicit market-path assumptions with
  traceable trade logs.
status: Public source
---

## Turn scattered messages into a timeline

A channel can put entry conditions in one message, chart stops in another, and position management in a later update. Signal Vision Backtest separates visual extraction, market preparation, event replay, and reporting so an outcome can be traced to its inputs and rules.

The parser extracts structured signals through a compatible vision model. The engine processes entries, partial exits, stops, and management events in time order. You can check message interpretation separately from execution assumptions.

## What the replay data can establish

`signal_parser/` handles message meaning; `backtest/engine.py` handles market data and replay. One-minute OHLC candles are expanded into synthetic price events. That is an intraminute path assumption, not a feed of actual individual ticks.

Use the project to study multimodal extraction or event-driven simulation. Check logs, cost settings, and path sensitivity against the inputs; historical replay is not evidence of live returns. The linked article has a reading and setup guide.
