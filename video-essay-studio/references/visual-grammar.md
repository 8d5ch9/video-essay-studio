# Visual Grammar

Use this reference when converting a locked transcript into semantic cues and visual modules.

## Narrative-to-visual mapping

| Spoken function | Module | Visual behavior |
|---|---|---|
| Counterintuitive claim | `keyword_backplate` or `quote_card` | One large phrase, 6-12 Chinese characters |
| Chapter turn | `chapter_card` | Number + chapter title, 6-10 frame enter |
| Website/data proof | `screenshot_window` | Clean crop, highlight box, source/date |
| Tool walkthrough | `browser_window` | UI card/recording, step label, pointer focus |
| Comparison/ranking | `ranking_card` | 3-8 rows, highlight only the decisive row |
| Quantitative evidence | `chart_card` | 3-5 data points, one conclusion, slow build |
| Causal mechanism | `flow_diagram` | 2-5 steps, reveal one step per keyword |
| Atmosphere/scene | `broll` | 1.5-3s clip, color matched, minimal overlay |
| Memorable close | `quote_card` | Short line, underline or accent reveal |

## One cue, one job

- A cue should prove or visualize one semantic block.
- Target 2-6 seconds per cue. Split anything over 8 seconds unless there is a deliberate pause.
- A single full-screen layout should not have more than 2-3 simultaneous animations.
- Keep the presenter/backplate separation clear: background brightness and saturation below the presenter; critical text outside the head/torso silhouette.

## Timing patterns at 30fps

| Element | Enter | Hold | Exit / replacement |
|---|---:|---:|---:|
| Keyword card | 6-10 frames | 1.5-4s | 4-6 frames or cut |
| Screenshot window | 8-10 frames | 2-5s | cut/fade 4 frames |
| Ranking rows | 2-3 frames stagger | 2-4s | cut to next evidence |
| Bar chart | 12-18 frames grow | 2-4s | hold or cut |
| Flow steps | 6 frames per step | until next step/keyword | cut |
| Red box/underline/spotlight | 2-6 frames | as long as relevant | 2-4 frames |
| Quote card | 6-10 frames wipe | 2-4s | hold then cut |

Large visual entrance should finish at or just before the keyword's first sound. Therefore set `leadFrames` near `enterFrames` for large modules; use 0-3 frame lead for small emphasis only.

## Asset standards

- 1920x1080 minimum; export Canva/Figma assets at 2x when possible.
- Static screenshots/rankings/charts: PNG; simple vector cards may be SVG.
- Transparent overlays: PNG with real alpha or Remotion component.
- Screen recordings: MP4/WebM, 30/60fps, clean cursor, no notifications or private data.
- Transparent presenter: WebM VP9 alpha preferred for Remotion.
- Every evidence asset gets a source/date note in `cue.source` or `props`.
- Do not use unverifiable metrics, cropped-out context, or unlicensed footage.

## Review criteria

- With sound off, the sequence still communicates the argument structure.
- With eyes closed, the script contains the complete argument.
- At each keyword onset, the corresponding visual is already dominant (not just beginning to enter).
- On a phone-sized preview, screenshots, numbers, and captions are readable in under one second.
- Every visual exists because of a semantic cue; no decorative filler.
