---
slug: podcast-quote-pipeline-introduction
title: From Long Podcasts to Shareable Quote Collages
description: How Podcast Quote Pipeline cleans original-language captions,
  retains timestamps, grabs video frames, and assembles an attributed portrait
  collage.
---

Only a few lines of a long interview may be worth keeping. Turning them into a shareable image still takes work: finding captions and times, choosing frames, setting the text, and recording the source.

I organized those steps as **Podcast Quote Pipeline**, an Agent workflow backed by Python scripts. It screens original-language captions from YouTube interviews for candidate quotes, retains timestamps, extracts frames, and creates a portrait collage. The repository is private; this post describes its design.

## Tie the quote back to its source

A picture that looks like a screenshot can be an edited graphic, and a fluent sentence can still be misleading out of context. This workflow uses real video frames and auto-generated captions from the same video, then typesets the words anew. **The captions are overlaid by the pipeline, not burned into the source footage.**

```text
Choose material → obtain video and original-language captions
→ clean and reassemble sentences → shortlist and review
→ extract frames by timestamp → compose the image
→ prepare the release copy and schedule
```

A timestamp lets you hear the sentence again, check the speaker, and recover any condition that surrounded it. Review names, terms, and negations against the audio, because automatic captions can be wrong.

## Rolling captions are not sentences

Live-style captions overlap as a thought unfolds. Treating every line as independent would leave repeats and fragments.

1. Strip inline timing and display markup.
2. Merge nearby rolling lines with matching prefixes.
3. Stitch pieces through sentence-ending punctuation, keeping the first segment’s timestamp.

Length and topic keywords narrow the shortlist and filter some sound cues, such as laughter and music. These lightweight rules depend on punctuation and the caption format. A person still chooses sentences that are complete, faithful to the context, and coherent together.

## One main frame and four caption strips

The current template produces a **1440 × 1920** PNG: one main frame followed by four tightly cropped strips, with white text outlined in black, attribution, and a footer.

<figure style="margin: 1.5rem 0;">
  <a href="/images/podcast-quote-pipeline/leao_podpah_quote_01.png" style="display: block; max-width: 440px; margin-inline: auto;">
    <img src="/images/podcast-quote-pipeline/leao_podpah_quote_01.png" alt="Rafael Leão’s Portuguese podcast quote collage, with a main frame, four caption strips, and attribution." width="1440" height="1920" loading="lazy" />
  </a>
  <figcaption>The original example from the project README. Footage: <a href="https://www.youtube.com/watch?v=IOTvd2wwwdU">Rafael Leão on Podpah #1063</a>. Portuguese captions were typeset by the project. Click the image for full size.</figcaption>
</figure>

The main image establishes the speaker and setting; the strips carry the remaining lines. A fixed layout leaves the editor free to focus on quotes, frames, and line breaks. ffmpeg extracts frames; Pillow composites them. Separating the two lets you revise typography or attribution without repeating caption extraction.

The template uses Windows fonts and pre-broken lines. On another OS or in another language, check font coverage and capacity; long strings can crowd or overrun the bands.

## Put human judgment where it matters

The Agent instructions organize material selection, preparation, extraction, composition, and the schedule. Scripts handle captions and image generation. People still choose the material and quotes, check the wording, and approve release. The scripts do not connect to a social publishing API.

Don’t insist on five lines from a fragmentary conversation. A better source or fewer assets may be the right decision. Individually accurate quotes from different times can also sound like one continuous statement when arranged side by side.

## Reusing the workflow in another language

Portuguese was the starting point. The stages are reusable, but verify the caption track and recognition quality; adapt the terms, punctuation, and candidate length; look at fonts, line breaking, and readability; and ask someone who understands the language to check the final meaning. Moving to Chinese, for example, is more than a change of search terms.

## Keep attribution and permissions in the workflow

A source line lets readers follow the trail; it doesn’t give permission to use footage. Before public distribution, check the terms on video, likeness, and quotations and the rules of the platforms involved. Start with interviews you made or have permission to use.

Make it clear that the captions were re-typeset. Keep the episode or a similarly specific locator and include a way to return to the original where possible.

## Turn repeat work into an editable process

A candidate leads back to a caption, the caption to a timestamp, the timestamp to a frame, and the finished image retains the source. The next time, you can reuse those steps and spend the time on whether the words are worth keeping, accurate, and traceable. That is where automation helps without removing the checks the content deserves.
