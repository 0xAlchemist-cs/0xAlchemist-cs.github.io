---
title: 'Redrawing KiCad Art Boards in EasyEDA Pro, and Proving It'
description: 'Turning KiCad boards into native EasyEDA Pro projects: computed coordinates, rollback-safe writes, and proof by read-back signature and a per-layer Gerber comparison.'
slug: 'linmo-eda-kicad-to-easyeda'
references:
  - title: 'Run API Gateway: an EasyEDA Pro extension that connects the editor to AI tools over MCP'
    url: 'https://ext.lceda.cn/item/oshwhub/run-api-gateway'
  - title: 'Run API Gateway source (Apache-2.0)'
    url: 'https://github.com/easyeda/eext-run-api-gateway'
  - title: 'EasyEDA Pro API docs: extension quick start for AI'
    url: 'https://prodocs.easyeda.com/cn/api/guide/how-to-start-for-ai.html'
  - title: 'KiCad file format documentation'
    url: 'https://dev-docs.kicad.org/en/file-formats/sexpr-intro/index.html'
  - title: 'Ucamco Gerber format'
    url: 'https://www.ucamco.com/en/gerber'
---

I have three PCB art cards themed on characters from the novel _Dragon Raja_. All three were drawn in KiCad: 65 × 95 mm with R2 corners, and no components, vias, or traces on them. The artwork is made entirely of copper on both sides, solder-mask openings, and silkscreen. The sources are the `.kicad_pcb` projects and the Gerber files they export.

What I needed was not the Gerber, though. **I needed a native project in EasyEDA Pro**: artwork made of fill primitives that can still be edited in the editor, and an outline that is a real board outline rather than a picture pasted on top. I turned the job into an Agent Skill and call it Linmo EDA. 临摹 (linmo) is what you do when you copy a model stroke by stroke. The repository is private for now, and this post describes how the approach works.

“Copying” sounds like the easy half. The half that takes real work is **proving that the copy is right.** A card has several thousand polygons. Nobody can tell by eye which stroke went missing in the editor, and “it looks the same” is no reason to send the files to a fab. So the workflow holds itself to three rules: the primitives are native to EasyEDA, the coordinates are computed, and the result is verified.

## First, decide whether the board should be copied at all

The workflow only handles graphics: copper, solder-mask openings, silkscreen, and the board outline. Before drawing anything it reads the source files, and it stops to confirm the scope when it finds any of the following:

- Footprints, traces, vias, or copper zones, which mean this is a circuit board. Only the graphics will be drawn.
- Clear-polarity regions, outlines drawn with a stroke width, or flash pads in the Gerber. The converter does not draw them. It counts them as not converted, and any non-zero count has to be reported.
- An outline that is not a rectangle with rounded corners. Only that shape has been verified.
- Vectors such as text, arcs, or polylines on a graphics layer. The converter handles polygons only.

My three cards are the kind that can be done end to end without a pause: the text is already outlined, the artwork is already polygons, and the not-converted list comes back empty.

## Coordinates are converted, not placed

KiCad uses millimetres with Y pointing down. EasyEDA Pro uses mils with Y pointing up. The conversion script moves the origin to the lower-left corner of the board, converts everything with one transform, and rounds to the editor’s four decimal places:

```text
X = (x − board left) × 1000 / 25.4
Y = (board bottom − y) × 1000 / 25.4
```

Two things are easy to get wrong. The first is the bottom layer. KiCad and EasyEDA both store bottom-layer geometry in mirrored coordinates, so the same transform applies. Adding a mirror step flips the artwork left to right. The second is the outline stroke width. EasyEDA creates a board outline with a 10 mil stroke by default, while the source outline is 0.05 mm, about 1.97 mil. Without passing the width explicitly, the outline layer comes out visibly different in the comparison.

A polygon must also be closed explicitly, with the first point repeated at the end. Given an open path, the fill-creation API throws an error that has nothing to do with “closed”, leaves no half-built primitive behind, and gives no hint why.

The output is one JSON file per layer plus a manifest. The manifest gives the outline parameters ready to hand to EasyEDA: `{x: 0, y: 3740.1575, width: 2559.0551, height: 3740.1575, cornerRadius: 78.7402}`. Converted back, that is 65 × 95 mm with R2 corners.

## Getting an agent to draw thousands of polygons reliably

EasyEDA Pro can be connected to AI tools through the Run API Gateway extension, which lets an agent run scripts inside the running editor. In practice a few constraints decide how those scripts must be written.

**Scripts cannot read the disk.** Under the extension permissions I have, data only moves through script return values and local HTTP. So the layer JSON is served by a temporary HTTP server that listens on localhost only and is stopped once the drawing is done.

**Each call is one command group.** Every write is wrapped in a command group that is either committed or rolled back as a whole. A failure at any step leaves nothing half-finished behind. Rolling back a whole layer takes 124 ms.

**Tool calls time out; scripts do not stop.** The caller times out after about 30 seconds, while the script keeps running inside the editor until it finishes. Rerunning it at that point draws the same layer twice. So the loop carries its own time budget, stops when the budget runs out, and returns the index to resume from. After a timeout, the first step is to probe progress, then decide whether to resume or to delete the whole layer and redraw it.

Before drawing for real there are two safety checks. The first is a self-test: create 3 test fills and 1 deliberately open path, then delete and roll back, confirming four things: closed paths can be created, open paths are rejected, batch delete by ID works, and rollback restores everything. The second is a trial run of 200 polygons in rollback mode, to confirm the data channel works.

For speed, a simple rectangle takes about 3 ms. The bottom silkscreen layer, with 2405 polygons and 55,763 vertices, took 8.5 seconds.

<figure style="margin: 1.5rem 0">
  <a href="/images/linmo-eda/easyeda-canvas.png">
    <img src="/images/linmo-eda/easyeda-canvas.png" alt="The EasyEDA Pro editor canvas: the redrawn art card appears as red and yellow fill primitives, surrounded by the rulers and grid of the editor" width="1400" height="1019" loading="lazy" />
  </a>
  <figcaption>The redrawn board in EasyEDA Pro. The artwork consists of native fill primitives; the rulers and grid around it belong to the editor. Click to view at full size.</figcaption>
</figure>

## First check: the read-back signature

Drawn is not the same as drawn correctly. The first check reads the board back and compares it with the source data layer by layer.

For each fill on each layer, take its polygon vertices, drop the repeated first point at the end, sort the point set, and compute an FNV-1a hash. Then take the XOR and the sum across the layer. Each layer yields four numbers: fill count, vertex count, XOR, and sum, and all four must equal the ones computed from the source data. Together they establish two things: the count is right, and every vertex of every polygon is in the right place.

The reason for comparing signatures instead of coordinate arrays is that the same polygon often starts at a different vertex in the two data sets. The geometry is identical while the arrays are not. On the Zihang-Chu card, 2646 of the 2924 polygons are like this. Comparing coordinate by coordinate would produce the false conclusion that they all differ. The signature depends only on the set of points, so the start vertex and the order do not matter.

The two conversion paths can cross-check each other the same way. Convert the Zihang-Chu card once from the `.kicad_pcb` and once from the Gerber, then compare signatures. Only 1 polygon on the bottom silkscreen differs. In the KiCad source it has one extra vertex, a segment about 10 nm long that KiCad dropped when exporting the Gerber.

## Second check: a layer-by-layer Gerber comparison

The read-back signature proves that every vertex on the board is right. Whether the manufacturing data is right needs one more step: have EasyEDA export Gerber, and compare it with the original Gerber layer by layer.

The comparison script rasterises every layer of both Gerber sets at 40 px/mm, aligns them by the bounding box of the outline layer, and computes the intersection over union (IoU) together with the area found only in the original and only in the new set. The criterion is not an IoU of exactly 1, because noise at raster edges keeps it slightly below 1. The criterion is that **the area deviating by more than 0.025 mm must be 0 on both sides**. When it is not, the diff image marks the part the original has and the new one lacks in red, and the part only the new one has in blue.

When there is only a KiCad source and no Gerber, the KiCad command line exports a set to serve as the baseline. That path has been verified: the Gerber exported from the command line matches the seven layers exported from the KiCad GUI, raster for raster.

<figure style="margin: 1.5rem 0">
  <div style="display: flex; flex-wrap: wrap; gap: 12px; justify-content: center;">
    <a href="/images/linmo-eda/xiami-redrawn-front.png" style="display: block; flex: 1 1 260px; max-width: 340px;">
      <img src="/images/linmo-eda/xiami-redrawn-front.png" alt="Front preview of the XiaMi card, rendered from the Gerber exported by EasyEDA: white line art and gold openings on a black solder mask" width="670" height="970" loading="lazy" />
    </a>
    <a href="/images/linmo-eda/diff-top-silkscreen.png" style="display: block; flex: 1 1 260px; max-width: 340px;">
      <img src="/images/linmo-eda/diff-top-silkscreen.png" alt="Diff image of the top silkscreen of the XiaMi card: the whole portrait line art appears grey, meaning both sides overlap, and no red or blue difference regions are visible" width="670" height="970" loading="lazy" />
    </a>
  </div>
  <figcaption>The XiaMi card after redrawing. Left: a front preview rendered from the Gerber exported by EasyEDA. Right: the diff image for the top silkscreen. Grey is where the two sides overlap, red is in the original but missing from the new one, and blue is extra in the new one. The out-of-tolerance area on this layer is 0, so neither red nor blue appears.</figcaption>
</figure>

## Measured results for the three cards

All three cards went through the same workflow. The polygon and vertex counts in the table come from converting the source files. The comparison data comes from comparing the Gerber exported by EasyEDA against the original Gerber, layer by layer, for all seven layers. The report for Ricardo-Lu was not saved with the delivery files at the time, so that row was recomputed later with the same script from the two Gerber sets that were kept.

<table>
  <thead>
    <tr>
      <th>Card</th>
      <th style="white-space: nowrap">Polygons</th>
      <th style="white-space: nowrap">Vertices</th>
      <th>Copper IoU</th>
      <th>Mask and silkscreen IoU</th>
      <th>Outline IoU</th>
      <th style="white-space: nowrap">Beyond<br />tolerance</th>
    </tr>
  </thead>
  <tbody style="white-space: nowrap">
    <tr>
      <td>Ricardo-Lu</td>
      <td>4,973</td>
      <td>122,423</td>
      <td>1.00000</td>
      <td>0.99999</td>
      <td>0.99988</td>
      <td>0</td>
    </tr>
    <tr>
      <td>XiaMi</td>
      <td>4,942</td>
      <td>128,469</td>
      <td>1.00000</td>
      <td>0.99999</td>
      <td>0.99988</td>
      <td>0</td>
    </tr>
    <tr>
      <td>Zihang-Chu V2</td>
      <td>2,924</td>
      <td>87,364</td>
      <td>1.00000</td>
      <td>0.99999–1.00000</td>
      <td>0.99988</td>
      <td>0</td>
    </tr>
  </tbody>
</table>

The last column is the area beyond the 0.025 mm tolerance, and it is 0 on every layer for all three cards. Of the seven layers, the copper layers are solid pours with a single polygon on each side, which is why their IoU is 1. The outline is a thin line 0.05 mm wide, two pixels at 40 px/mm, so edge pixels make up a large share of it, and the same sub-pixel deviation drags its IoU down to 0.99988. That is my explanation based on the line width and the difference area; the report itself only gives the numbers. In all three reports, the bounding box of the outline layer is 65 × 95 mm before and after.

The read-back signature and DRC results need a separate note. On the XiaMi card (4942 polygons), all four numbers match on all six layers. That result is written into the skill’s documentation as a reference for regression checks. The signature comparison for the other two cards, and the DRC output for all three inside EasyEDA, were not archived, so I only report the Gerber comparison.

<figure style="margin: 1.5rem 0">
  <a href="/images/linmo-eda/compare-with-source.png">
    <img src="/images/linmo-eda/compare-with-source.png" alt="Front and back of the Zihang-Chu card side by side: on the left, the two previews from the source package; on the right, the result of redrawing it in EasyEDA Pro and rendering the exported Gerber; the two sets match" width="1600" height="596" loading="lazy" />
  </a>
  <figcaption>Front and back of the Zihang-Chu card. Left: the previews from the source package. Right: after redrawing in EasyEDA Pro, rendered from the Gerber it exported.</figcaption>
</figure>

## What this does not prove

There is a third step in the workflow as well: run DRC inside EasyEDA, expect 0 errors, and take a canvas image to check the whole board by eye. It complements the first two, but even the three together have limits.

- **Matching manufacturing data does not prove the physical board is good.** The comparison proves that the Gerber exported by EasyEDA matches the source Gerber within a 0.025 mm tolerance. What the finished board looks like still depends on the fab’s process and review.
- **Verified in one environment only.** All scripts have only been run in EasyEDA Pro 4.1.128, desktop edition. The browser edition has APIs that hang the renderer, so the scripts cannot be used there as they are.
- **Graphics only.** Circuit boards with components, pads, or traces, and outlines other than a rounded rectangle, are outside the verified range.
- **Extracted archives are treated as untrusted data.** Each archive is extracted into a new, empty directory. Scripts are never placed inside it, Python runs in isolated mode, and paths are passed as arguments.

Reports follow the same rule: say plainly when a check was not done, instead of “should be fine”. The person ordering this board relies on exactly this report.

The most useful thing to remember from this work is that “done drawing” and “drawn correctly” are two different things. An agent can draw thousands of polygons in a few seconds, but without a read-back and a comparison there is no reason to believe it drew them right. Computed coordinates, rollback-safe writes, and a result verified by two independent methods: only when all three are in place is the file worth sending to production.
