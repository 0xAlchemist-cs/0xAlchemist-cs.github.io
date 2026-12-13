---
slug: signal-vision-backtest-introduction
title: 'Signal Vision Backtest: From Messages to Replay'
description: A Python tool that structures text and chart signals and replays
  them from one-minute bars while preserving assumptions and individual trade
  logs.
references:
  - title: Repository and README
    url: https://github.com/0xAlchemist-cs/signal-vision-backtest/tree/895c6a32a7126c400bd04a5a06f88672080dce36
  - title: Text and chart parser
    url: https://github.com/0xAlchemist-cs/signal-vision-backtest/blob/895c6a32a7126c400bd04a5a06f88672080dce36/signal_parser/parser.py
  - title: Vision extraction prompt
    url: https://github.com/0xAlchemist-cs/signal-vision-backtest/blob/895c6a32a7126c400bd04a5a06f88672080dce36/prompts/signal_vision_prompt.md
  - title: Replay engine and report generator
    url: https://github.com/0xAlchemist-cs/signal-vision-backtest/blob/895c6a32a7126c400bd04a5a06f88672080dce36/backtest/engine.py
  - title: Conditional entry example
    url: https://github.com/0xAlchemist-cs/signal-vision-backtest/blob/895c6a32a7126c400bd04a5a06f88672080dce36/examples/conditional_signal.json
---

A trading message may give an entry range in text, draw a stop on a chart, and add a management instruction hours later. To study it historically, reconstruct the sequence before measuring any result.

[Signal Vision Backtest](https://github.com/0xAlchemist-cs/signal-vision-backtest) structures these messages, combines them with market data and execution rules, and produces auditable trade logs.

## Understand the full message first

A channel message rarely follows a form. Entry, add-on, and exit instructions can coexist, with conflicting numbers in text and images. The visual parser sends both to an image-capable OpenAI-compatible model and extracts instrument, direction, entry, stop, and targets. Explicit text numbers take priority; the chart supplies missing values or context for anomalies.

The result also distinguishes a new entry from a recap, analysis, or chat. A comment that a trade has already closed should not be a new signal. Text-only prefiltering uses price and action cues to reduce irrelevant calls; attached charts still get a chance to pass through.

## Separate the stages from input to report

| Stage          | Code                             | Role                                                      |
| -------------- | -------------------------------- | --------------------------------------------------------- |
| Gather input   | `fetch/`                         | Channel history and chart attachments                     |
| Parse meaning  | `signal_parser/`, `prompts/`     | Fields and intent                                         |
| Prepare prices | `Market` in `backtest/engine.py` | Symbols and cached minute bars                            |
| Replay         | `Sim` in the engine              | Chronological entries, stops, exits, and later management |
| Review         | Report generator                 | Trade logs, aggregates, and data-quality notes            |

A correctly interpreted message may still fail to fill because a stop is missing, the condition never fires, or market data is incomplete. Those reasons belong in the report.

## Represent trigger conditions explicitly

Breaking a level and waiting for a four-hour close are different conditions. The entry and stop can have independent rules:

```json
{
  "conditional": true,
  "entry_trigger_type": "close_based",
  "entry_timeframe": "4H",
  "stop_trigger_type": "intrabar"
}
```

Here the entry needs confirmation at the four-hour close; the stop uses a price touch after entry. Order type, price, and other fields are still required. The fragment is a schema illustration. Preserving trigger details lets you locate a discrepancy in the message, model interpretation, or execution rules.

## Replay depends on an assumed price path

The engine expands each one-minute OHLC candle into synthetic events at 0, 20, 40, and 59.999 seconds. Messages enter the timeline at their original timestamps, letting the engine reason about relative timing more precisely than checking each candle as a whole.

Those are **simulated paths through minute bars**, not observed seconds or ticks. OHLC does not tell you when the high or low happened. The engine offers different orders for them, which can change outcomes when a stop and target are both touched in one candle. Conflict records help locate those cases; read the path assumption alongside the statistics.

## Compare exits on the same signals

- `r_ladder` defaults to closing 40% of the initial position at +1R and moving to breakeven, then closing another 40% at +2R. Later management and stops handle the remainder.
- `tp_ladder` exits at the signal’s targets, each for a specified share of the original position.

R is a unit of initial risk. These defaults are configurable and do not establish that one strategy is always superior. Replay accounts for fees, configurable slippage, and funding; costs and some data-quality checks appear in the reports.

## How to read or run it

Start with `examples/`, then read the parser and engine. With Python 3.10+, installed dependencies, and `signals.json` and `manages.json` in the working directory, Bash can run:

```bash
export SVB_WORK="./work"
python backtest/engine.py sim
python backtest/engine.py report
```

See the README for setup. Visual extraction needs a vision endpoint that may cost money; source review and using structured inputs need no model call. Confirm authorization for channel data and follow platform rules for collection.

The project is useful for studying multimodal extraction, message intent, and event-driven replay. Every aggregate is meant to lead back to inputs and assumptions. Verify extraction, data, and path sensitivity before drawing conclusions. This is a research implementation, not a claim of live returns or investment advice. The post describes repository snapshot `895c6a3`.
