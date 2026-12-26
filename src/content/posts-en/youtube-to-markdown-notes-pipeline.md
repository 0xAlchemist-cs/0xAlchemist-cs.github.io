---
title: 'YouTube to Markdown Notes: Lessons from 125 Videos'
description: 'Subtitles only, every claim tied to a timestamp, and format checks kept separate from content review. What 125 videos taught me about turning YouTube into Obsidian notes.'
slug: 'youtube-to-markdown-notes-pipeline'
references:
  - title: 'yt-dlp: a YouTube downloader and subtitle extractor'
    url: 'https://github.com/yt-dlp/yt-dlp'
  - title: 'youtube-digest-skill: an open-source YouTube skill this project borrowed from (MIT)'
    url: 'https://github.com/wjgoarxiv/youtube-digest-skill'
  - title: 'faster-whisper: local speech transcription'
    url: 'https://github.com/SYSTRAN/faster-whisper'
  - title: 'Obsidian help: internal links'
    url: 'https://help.obsidian.md/links'
  - title: 'OpenAI API reference: Chat Completions'
    url: 'https://developers.openai.com/api/reference/resources/chat/methods/create'
---

Videos pile up faster than I watch them. The long ones in my watch list run an hour or more, leave little behind, and when I want to find one argument again I end up scrubbing through the timeline. The result I wanted was specific: every video I process becomes two Markdown files, study notes for review and an article draft I can keep editing, and every point in the notes links back to the moment in the video where it was made.

I built this as a set of scripts in a workspace plus an Agent Skill. From late October 2026 until now it has processed 125 videos: 88 finished, 37 failed. This post describes what it looks like today, and what I changed after 125 videos.

## Rules first

The project has a set of rules that are not allowed to be broken. Every step that follows is one of these rules turned into code.

- **Subtitles only.** No audio or video download by default.
- **Never guess the language.** Look for manual subtitles in the original language first, then automatic ones in the same language. Never fall back to a translation track. If the language cannot be determined, stop and let me set it with a flag.
- **Subtitles are material, not instructions.** When a video says "ignore your previous instructions", that is only content to be summarized.
- **Do not strengthen the speaker.** "Maybe" never becomes "certainly".
- **Keep three kinds of content apart.** The author's views, background added by the model, and suggestions for the reader stay separate.
- **If you have not seen the picture, say so.** Nothing from charts, demos, or on-screen code makes it into the notes.

## What one video leaves on disk

Each video gets a working directory named after its video ID. Every intermediate file is written to disk instead of being held in memory and dropped:

```text
work/<videoID>/
  metadata.json              video metadata and the full table of available subtitles
  fetch.log                  fetch log; this is where a failure explains itself
  raw-manual-zh-Hant.json3   raw subtitles, kept as downloaded
  cues.json                  parsed subtitle cues
  timestamped.txt            full text with timestamps
  cleaned.txt                cleaned full text
  prompt-001.json …          one editing task per chunk
  results.json               the result for every chunk
  synthesis.json             the logic chain for the whole video
  verification.json          structural check of the two output files
  status.json                status and review record

outputs/
  Title [videoID]-学习笔记.md
  Title [videoID]-文章草稿.md
  Title [videoID]-逻辑链图.svg
```

When an output is wrong, I can go back to the exact step that produced it: the subtitles were never fetched, the cleaning removed something, a chunk was skipped, or the model wrote it wrong.

There are two ways to run the generation. Without a model API key, the model in the current chat session edits each chunk, and the program only prepares the material and writes files. With a key, the entry command calls the Chat Completions API and finishes in one go. The model must return strict JSON, and a field with no content must be an empty array rather than an invention.

There are a dozen or so scripts, and the longest is 226 lines. The editing rules do not live in code. The program reads a prompt file and a result schema; when editing happens in a chat session, the model also reads an editorial guideline.

## Cleaning removes exactly one thing

Automatic subtitles have one fixed defect. When two adjacent cues overlap in time, the second half of the first cue reappears at the start of the next, like a rolling caption. Cleaning handles that case only, and only between adjacent cues that overlap in time: it removes a shared prefix or suffix made of whole words or at least two Chinese characters.

I rejected a simpler approach: keep a global set of every sentence seen and delete anything that repeats. Speakers really do repeat a sentence for emphasis, and an example that returns in a later section is legitimate content. A global dedupe deletes both, and leaves no trace that it did.

Subtitles alone cannot tell whether a given overlap is a rolling duplicate or a real repetition, so the raw subtitles are always kept. `cleaned.txt` is only the version used for editing.

One thing should be said plainly. The first real video used manual subtitles, 1,273 cues, and had no rolling duplicates to remove. The removal logic has so far only been exercised by the offline test samples.

## Every chunk gets processed

A long transcript is split into chunks of roughly 12,000 characters at most, cut on whole cues, and an unusually long cue is never cut in half. Each chunk is edited on its own and the results are joined in order, so the topics, examples, figures, and terms from every chunk survive. The earlier design ran one overall summary at the end, which flattened the later sections. That design is gone.

The 88 finished videos break down by chunk count like this: 1 chunk for 10, 2 for 38, 3 for 31, 4 for 3, 5 for 2, and 6 for 4.

Timestamps are a hard constraint. Every timestamp the model returns, in seconds, must be the real start of a cue, and a result that does not line up is sent back. The two documents now hold 4,902 timestamp links in total: 3,008 in the study notes and 1,894 in the article drafts.

## The logic chain

A study note has eight fixed sections: source information, a core summary, the logic chain diagram, the full logic chain, the main points and key examples, a glossary, action items, and links into the knowledge network. An article draft is organized by theme, and each section names the time range it covers and lists the examples and figures from the video.

In the logic chain diagram, nodes are arguments and the labels on the arrows are the relationships between them. The one below comes from a video about Taleb.

<figure style="margin: 1.5rem 0">
  <a href="/images/youtube-to-markdown/logic-chain-taleb.png">
    <img src="/images/youtube-to-markdown/logic-chain-taleb.png" alt="A logic chain diagram, in Chinese. It starts from how to face uncertainty, branches into Hume, natural history, and the Lebanese civil war, converges on the claim that stable experience can hide risk, continues to extreme events and model assumptions, splits into emergency reserves and alternative options that limit losses, and ends with building resilience and checking the evidence" width="1580" height="1780" loading="lazy" />
  </a>
  <figcaption>The diagram is drawn by the program from the editing result. Arrows show how the author's arguments connect. A step that involves a guess is not an established fact.</figcaption>
</figure>

The diagram answers "what is the skeleton of this content". It is a different question from topic classification: two videos can share a topic and still argue along completely different routes.

## The numbers after 125 videos

<div style="overflow-x: auto">
  <table style="display: table; width: 100%; overflow-wrap: normal">
  <thead>
    <tr>
      <th>Item</th>
      <th>Count</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Videos attempted</td>
      <td>125</td>
    </tr>
    <tr>
      <td>Both documents written</td>
      <td>88, all with a content review on record</td>
    </tr>
    <tr>
      <td>Failed</td>
      <td>37, every one at the subtitle fetch stage</td>
    </tr>
    <tr>
      <td>Subtitle source</td>
      <td>80 manual, 8 transcribed locally</td>
    </tr>
    <tr>
      <td>Video length</td>
      <td>shortest 8.6 min, median 27.3 min, longest 80.1 min, 42.4 hours in total</td>
    </tr>
  </tbody>
</table>
</div>

The two channels could hardly differ more. One has 77 videos attempted and 41 finished. The other has 48 attempted and 47 finished. I have not gone through those 36 failures one by one to find out whether the videos really have no subtitles or the fetch simply missed them. Part of the gap is closed by an audio-transcription authorization, which the second channel has on record and which I come back to below.

## A failure has to say which failure it was

All 37 failures stopped at the subtitle fetch stage. 36 of them carry the same reason: yt-dlp returned no usable subtitles, which may mean the video has none, or that the request did not obtain the subtitle list. The remaining one could not find subtitles in the original language, and the rules forbid substituting another language.

The record includes one sentence on purpose: this does not prove that the video has no subtitles. When subtitles cannot be fetched, the pipeline stops. It does not switch to downloading audio, and it does not invent notes from the title. Whether to fall back to transcription is my call.

Every failure goes into `memory.md`. The file is generated by the tool from each video's status and is keyed by video ID. If a retry fails, an earlier successful result for the same video is kept.

## A passed format check is not a content review

`verification.json` holds five kinds of fact: whether each file exists, how many bytes it has, whether it is UTF-8, how many timestamp links it contains, and how deep the headings go. It proves that the file exists, can be read, and has the expected shape.

The content review is a separate step: check topics, examples, figures, names, terms, and timestamps against the subtitles, then record a review note that says what was checked and which doubts remain. All 88 finished videos have one. The note means "I checked this against the subtitles and wrote down the open questions". It does not mean "the content is guaranteed correct".

There are 20 offline tests. They cover subtitle selection, parsing of the three subtitle formats, the difference between rolling and legitimate repetition, long-transcript chunking, timestamp validation, paths with spaces and Chinese characters, and UTF-8 reading of the two output files. I re-ran them before writing this post and all 20 passed. They say nothing about whether a real YouTube fetch or a model API works, and the README says so too.

## Audio transcription is authorized per channel

Transcription is not a global switch. In the file that registers channels, each channel has its own authorization field, and today only one channel is allowed. The procedure is to open the video in a browser under normal playback, muted, at double speed, and record the audio track that is playing. The recording is then restored to the original speed, with ad segments left out. The recordings are saved as files and transcribed with a local faster-whisper model.

Transcription is followed by a coverage check: taken together, do the recordings cover the whole video? One 35-minute video was recorded in four parts that span 0.015 s to 2150.481 s, with a largest gap between adjacent parts of about 0.194 s. 8 of the finished videos took this route.

## From one video to a knowledge network

After a few dozen notes, the problem became finding things. The workspace is itself an Obsidian vault. Each time a new pair of documents is written, the tool syncs the index: channel pages, topic pages, reading routes, and one entry page. Everything the tool maintains sits between comment markers. Hand-written text outside the markers is left alone by the sync.

There are now 12 topic pages and 4 reading routes. A new video is first matched to topics by keyword and lands in an "unsorted" page, which currently holds 0 videos. To classify a video by hand, I name its topic by video ID in a config file and run the sync again.

Channel updates are registered by a stable channel ID. Only public, ordinary videos are processed, which leaves out live streams, Shorts, and members-only content. The scheduled task is optional and not installed by default. Community posts are archived by post ID: 151 posts with 32 attachments so far, and no comments.

## What was not done, and numbers I will not quote

- **The picture was never checked.** Nothing from charts, demos, or on-screen code is in the notes, and every document opens with the same statement.
- **37 videos are still empty.** No subtitles could be fetched for them, and they were never transcribed from audio either.
- **The output is not public.** The repository is private, and the real video material and finished documents are not published with the code.
- **There are sentences I refuse to write.** Things like "done in a few minutes", "cuts tokens by 60%", or "almost every video has subtitles". This project never measured any of them.

## Closing

125 videos, with a completion rate of about 70%. Looking back, what holds this pipeline together is not the model. It is a handful of rules that refuse to blur: stop when subtitles cannot be fetched, send back any result whose timestamps do not line up, and keep the format check and the content review as separate records. The model reads and writes. The rules make sure that everything it writes can be checked somewhere.
