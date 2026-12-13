---
slug: douyin-vault-skill-introduction
title: From Douyin Favorites to an Obsidian Vault
description: How douyin-vault-skill turns transcripts into searchable notes,
  topic pages, and questions you can use for active recall.
references:
  - title: Project instructions and case notes
    url: https://github.com/0xAlchemist-cs/douyin-vault-skill/blob/c34a56133a1d34329b0dbc6c9240bd22b0db2a37/README.md
  - title: Skill workflow and analysis template
    url: https://github.com/0xAlchemist-cs/douyin-vault-skill/blob/c34a56133a1d34329b0dbc6c9240bd22b0db2a37/SKILL.md
  - title: Transcription and resumption script
    url: https://github.com/0xAlchemist-cs/douyin-vault-skill/blob/c34a56133a1d34329b0dbc6c9240bd22b0db2a37/scripts/transcribe.py
  - title: Vault, question bank, and related-note builder
    url: https://github.com/0xAlchemist-cs/douyin-vault-skill/blob/c34a56133a1d34329b0dbc6c9240bd22b0db2a37/scripts/build_vault.py
---

You save an interesting video. Days later, you remember one idea but not which clip it came from. Even when you find it, there is a progress bar to scrub through again.

I built [douyin-vault-skill](https://github.com/0xAlchemist-cs/douyin-vault-skill) to connect video material, speech transcription, AI analysis, and Obsidian vault assembly. A favorite can become a note you can search, review, or test yourself on. The step I value most is keeping a few useful questions so there is a reason to return.

## From video material to a review cue

The Skill gives the workflow and templates. Python scripts handle downloads, transcription, and file assembly; browser collection and AI analysis remain separate.

```text
Video inventory → download and extract audio → transcribe
→ summarize and extract questions → Obsidian notes, topics, and question bank
```

| Output        | Use it to                                          |
| ------------- | -------------------------------------------------- |
| Video note    | See the source, summary, viewpoints, and questions |
| Transcript    | Check the wording behind a summary or answer       |
| Topic page    | Find material on a shared subject                  |
| Question bank | Review before unfolding an available answer        |
| Related notes | Explore the nearest pieces of material             |

Notes retain video links, dates, and durations so you can check ambiguous wording or transcription errors against the source.

## Turn “I watched it” into “I can answer it”

The analysis template asks for a one-line summary, core points, specific questions, and a topic. A learning video might lead to questions about how active recall differs from rereading, what makes a question concrete, or where to use an idea today. Actual questions and answers depend on that source.

The builder reads questions from analysis files. Matching optional `answers` files produce collapsible Obsidian answer blocks; otherwise, questions appear as checkboxes. Try answering first, then reveal the answer or return to the transcript.

## Connect material by ID and notes by topic

Adding videos may change their date-based sequence numbers. Transcripts and analysis match by video ID, leaving sequence numbers for display.

The script uses character bigram frequency and cosine similarity for titles, summaries, points, and questions, with an extra score for shared topics. It suggests up to three notes above the threshold. No vector database is required. Synonyms and deeper argumentative relationships are still worth linking by hand. The graph styles topics, notes, and questions separately and filters transcript nodes by default.

## Split slow stages so they can resume

`transcribe.py` extracts 16 kHz mono audio through ffmpeg and uses faster-whisper. It defaults to `large-v3`, prefers CUDA, and tries CPU int8 if initialization fails. It writes text, subtitle files, and a manifest keyed by video ID, so successful items can be skipped. Each stage keeps intermediate output for diagnosis.

The README records one case with 111 videos, 553 questions, and 521 questions with answers. Those are the project’s reported case counts. Running the workflow needs Python, ffmpeg, and the transcription model, along with an Agent or model provider for analysis; provider costs vary.

## Build into a dedicated output folder

**The checked version of `build_vault.py` deletes and recreates the requested output directory.** Separate generated files from handwritten notes and back up anything you need to keep. With `videos.json`, `analysis`, and `transcripts` in the data directory, use a dedicated destination:

```bash
python scripts/build_vault.py ./data -o ./generated-vault --themes ./themes.json
```

The README’s note about protecting manual notes differs from this version’s actual rebuild behavior. Use data you have permission to access and process. The optional group-chat workflow needs participants’ authorization and a clear retention scope.

The point of the vault is to let one saved video lead to a question, and that question lead back to the source. Transcripts preserve wording, summaries support scanning, and topics and links help that material remain useful.
