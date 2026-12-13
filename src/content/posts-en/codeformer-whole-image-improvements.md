---
slug: codeformer-whole-image-improvements
title: CodeFormer Inference Beyond the Face Crop
description: A computer vision course project adding photo-scale face
  colorization, masked inpainting, original-size output, and a tighter
  paste-back mask.
references:
  - title:
      'CodeFormer paper: Towards Robust Blind Face Restoration with Codebook
      Lookup Transformer'
    url: https://arxiv.org/abs/2206.11253
  - title: Official usage and pretrained weights
    url: https://github.com/sczhou/CodeFormer/blob/b33cc7d639d6545bfcccc7e0bc6ae51f24e79c2b/README.md
  - title: Upstream whole-image restoration script
    url: https://github.com/sczhou/CodeFormer/blob/b33cc7d639d6545bfcccc7e0bc6ae51f24e79c2b/inference_codeformer.py
  - title: Upstream face colorization script
    url: https://github.com/sczhou/CodeFormer/blob/b33cc7d639d6545bfcccc7e0bc6ae51f24e79c2b/inference_colorization.py
  - title: Upstream face inpainting script
    url: https://github.com/sczhou/CodeFormer/blob/b33cc7d639d6545bfcccc7e0bc6ae51f24e79c2b/inference_inpainting.py
  - title: NTU S-Lab License 1.0
    url: https://github.com/sczhou/CodeFormer/blob/b33cc7d639d6545bfcccc7e0bc6ae51f24e79c2b/LICENSE
---

A photo needs work before a face model sees it: detect faces, align crops, and prepare masks. After inference, the results have to go back where they belong, with usable edges and the right image dimensions.

For a computer vision course project, I used [CodeFormer’s](https://github.com/sczhou/CodeFormer) pretrained weights and extended whole-photo face colorization and inpainting, added original-size output, and fixed color bleeding during paste-back. CodeFormer itself is the face restoration method by Shangchen Zhou and colleagues at NeurIPS 2022: a Transformer predicts entries in a discrete codebook to restore detail. My changes are to inference inputs, coordinates, and compositing, not the weights. [Paper](https://arxiv.org/abs/2206.11253)

## Connect the face-crop models to a photo

The upstream whole-image restoration script already detects, aligns, and pastes faces. The colorization and inpainting entrypoints instead expect **aligned 512×512 crops**. I reused the photo pipeline:

```text
Photo → detect faces → align to 512×512 → per-face inference
→ inverse transform → composite through a mask → save at target size
```

- `inference_colorization_whole.py` colorizes detected grayscale faces and pastes them back.
- `inference_inpainting_whole.py` takes a photo and mask, projects the mask into each face’s coordinates, then blends the result.

“Whole image” describes the input and output. These face models do not colorize the entire background or wardrobe.

## Check the actual file dimensions

Upstream restoration defaults to a 2× output. The helper also enlarges photos whose short edge is under 512 pixels, so `--upscale 1` alone does not necessarily preserve file size. I added `--keep_resolution` to record the input dimensions and resize the composited result back. The default behavior remains unchanged.

```bash
python inference_codeformer.py -w 0.7 -s 1 --keep_resolution \
  -i inputs/whole_imgs -o results/keep_res_all
```

| Sample | Input (px) | Old default output | Original-size output |
| ------ | ---------- | ------------------ | -------------------- |
| 00     | 491×310    | 1622×1024          | 491×310              |
| 01     | 248×189    | 1344×1024          | 248×189              |
| 02     | 1204×645   | 2408×1290          | 1204×645             |
| 03     | 400×225    | 1820×1024          | 400×225              |
| 04     | 225×225    | 1024×1024          | 225×225              |
| 05     | 191×264    | 1024×1416          | 191×264              |
| 06     | 726×838    | 1452×1676          | 726×838              |

All seven files matched their input width and height. Inference still uses a 512×512 face crop. Resizing previews to the same height can hide a file-size difference, so compare real dimensions or use the same scale.

## Colorized faces need a different paste-back path

On grayscale photos, `add_restored_face()` turns the restored result back to grayscale. That suits upstream restoration but removes newly generated color. The colorization path keeps the colored crop and skips colorization for already colored faces.

Then the seams around the neck looked wrong and skin tones reached clothing. The current parser weights map 13 to hair, 17 to neck, and 18 to clothing. The mask already included hair; the fix adds neck and keeps clothing out. I parse the **original aligned face**, not the colorized one, and then clear disallowed pixels again after blurring so opacity cannot spill back over the boundary.

```python
labels = parse_face(original_aligned_face)
allowed = np.isin(labels, [*range(1, 14), 15, 17])
alpha = allowed.astype(np.float32)
alpha = cv2.GaussianBlur(alpha, (101, 101), 11)
alpha = cv2.GaussianBlur(alpha, (101, 101), 11)
alpha[~allowed] = 0
```

<figure style="margin: 1.5rem 0">
  <a href="/images/codeformer-improvements/colorization-comparison.png">
    <img src="/images/codeformer-improvements/colorization-comparison.png" alt="Grayscale input, first colorization, and corrected paste-back. Less skin tone bleeds onto clothing in the third image." width="2238" height="420" loading="lazy" />
  </a>
  <figcaption>Left to right: grayscale input, initial whole-photo colorization, and the corrected composite. Click for full size. Input from CodeFormer; outputs from the local experiment.</figcaption>
</figure>

The important question was not how far the color could spread, but where it should stop.

## Align the photo and mask in the same coordinates

The mask has the dimensions of the photo, with white marking the damaged area. Reuse each face’s affine matrix with nearest-neighbor interpolation for the binary mask:

```python
mask_face = cv2.warpAffine(
    whole_image_mask, affine_matrix, (512, 512),
    flags=cv2.INTER_NEAREST,
)
```

Following upstream convention, paint the damaged area white before inference. On the aligned face, blend the prediction into the masked area and retain the rest; skip faces without sufficient mask overlap.

<figure style="margin: 1.5rem 0">
  <a href="/images/codeformer-improvements/inpainting-comparison.png">
    <img src="/images/codeformer-improvements/inpainting-comparison.png" alt="Masked repair restores the face in sample 06; white marks in the background remain." width="1038" height="400" loading="lazy" />
  </a>
  <figcaption>Damaged input, mask, and repair. The white strokes on the face are repaired; the background stroke stays. Upstream sample, with synthetic damage.</figcaption>
</figure>

Preserving unmasked pixels in the aligned crop is different from guaranteeing that no unmasked pixel in the final photo changes. The inverse transform, resampling, and blend still need scrutiny.

## Separate the effects in evaluation

I used the seven bundled photographs on Windows and an RTX 4060 Laptop GPU. Inpainting used synthetic white marks; restoration used downsampling, blur, noise, and JPEG degradation with the clean original as reference.

First, **all seven original-size outputs matched the source files when read directly**, without a resizing step in the evaluator. Second, **all 17 pairs of decoded aligned crops matched pixel for pixel** before paste-back when comparing the original colorization script with the photo pipeline. The colorization gains were integration and compositing, not a change in the model’s crop output.

Third, how did restoration compare with the clean reference? Higher PSNR means smaller pixel error; lower LPIPS means lower perceptual distance as measured by that metric.

| Sample | PSNR: input → output (dB) | LPIPS: input → output |
| ------ | ------------------------- | --------------------- |
| 00     | 26.37 → 26.42             | 0.3663 → 0.3416       |
| 01     | 26.98 → 27.26             | 0.2782 → 0.1674       |
| 02     | 34.72 → 34.11             | 0.2796 → 0.2873       |
| 03     | 29.16 → 29.09             | 0.2269 → 0.1947       |
| 04     | 25.62 → 25.98             | 0.3161 → 0.2803       |
| 05     | 25.45 → 25.54             | 0.3321 → 0.3129       |
| 06     | 35.00 → 33.48             | 0.2953 → 0.2959       |

PSNR improved for 4 of 7 samples and LPIPS for 5 of 7. These are joint results of the pretrained restoration model and the whole-image pipeline. The resolution control was verified separately.

In the masked repair of sample 06, in-mask PSNR rose from 4.94 to 7.03 dB. LPIPS after compositing the masked result into the reference fell from 0.0609 to 0.0517. That is a different input and evaluation area from the restoration table. The colorization experiment also measured Colorfulness as an indication that color survived the pipeline, not that its hue was correct. Inspect the clothing and neck in the images as well.

Full data: [output sizes](/downloads/codeformer-improvements/output-sizes.csv), [inpainting](/downloads/codeformer-improvements/inpainting.csv), [colorization](/downloads/codeformer-improvements/colorization.csv), [restoration](/downloads/codeformer-improvements/restoration.csv), and [paste-back Colorfulness](/downloads/codeformer-improvements/colorization-paste.csv).

## From model output to a usable photo

I used an AI assistant to help with changes, experiments, and documentation, then used comparisons to decide what to fix. The four deliverables are original-size output, full-photo face colorization, masked face repair, and color paste-back that respects region boundaries.

The model’s output is not the end of the work. The crop, mask coordinates, color handling, blend, and output checks determine whether someone can use it on an ordinary photo.
