---
name: video-essay-studio
description: Plan and produce cue-driven video-essay episodes with Remotion, FFmpeg, synchronized backplates, screenshots, rankings, charts, and bilingual captions. Use when turning a locked voiceover and visual assets into a repeatable video-essay pipeline; not for general-purpose NLE editing or unattended publishing.
---

# Video Essay Studio

Turn a locked voiceover into a cue-driven episode: `Cue Sheet -> Remotion composition -> FFmpeg deliverables`.

The skill operates through its CLI in `scripts/essay.mjs`. Use the CLI for deterministic project setup, transcription, validation, planning, rendering, QA, and FFmpeg export.

## Non-negotiable rules

1. **Lock the voiceover before final cues.** Never present ASR draft timings as production-ready.
2. **`cues.json` is the source of truth.** Visual timing, captions, modules, and effects must come from cues rather than duplicated hard-coded timelines.
3. **Large modules lead the keyword.** Start large visual transitions `6-10` frames before the keyword (at 30fps); red boxes, underlines, and small accents lead by `0-3` frames.
4. **One visual block proves one point.** Keep a cue to roughly 2-6 seconds. Split long blocks instead of holding a dense screen.
5. **Validate before rendering.** Fix all validation errors. Review warnings and do not render a preview until missing assets and unknown modules are resolved.
6. **Human gates remain mandatory:** original thesis, factual verification, source/copyright checks, asset quality, final clip selection, and publishing approval. Do not invent sources, metrics, or timestamps.
7. **Do not overwrite an existing non-empty project without explicit user permission.** `essay init --force` is destructive to generated files.
8. **Do not claim export success without checking output files.** Run `essay qa` after rendering and verify `reports/qa.md`.

## Workflow

### 1. Initialize or inspect

```bash
essay doctor
essay init <project-dir> --title "Episode title" --duration 240
```

Project layout:

```text
project/
  project.json
  cues.json
  script.md
  src/                  Remotion composition copied from the starter
  public/assets/        backplates, screenshots, rankings, charts, quotes, overlays, videos, audio, subtitles
  public/render-props.json
  output/
  reports/
```

If the user already has a project, inspect `project.json`, `cues.json`, and `reports/` before changing anything.

### 2. Ingest the locked voice and visuals

```bash
essay ingest <project-dir> --voice voice.wav --presenter presenter-alpha.webm --bgm bgm.mp3
```

- Presenter video should be alpha-enabled (WebM/VP9 or equivalent) if it must sit over the backplate.
- A green-screen or HeyGen source needs keying before final compositing. Prefer a real NLE/matting tool for high-quality hair edges; FFmpeg is acceptable for batch transcode/remux but not premium keying.
- Assets in `public/assets/...` are referenced by relative paths such as `assets/screenshots/ranking.png`.

### 3. Transcribe and draft cues

```bash
essay transcribe <project-dir> --model small --language zh
essay cues auto <project-dir>
```

`faster-whisper` must be available to the selected Python. Use `--python`, `--deps-dir`, or `ESSAY_PYTHON`/`ESSAY_PYDEPS` when dependencies live in a custom environment.

ASR creates only a draft. Read `references/visual-grammar.md`, inspect the transcript, and replace draft cues with semantic modules, verified trigger words, captions, assets, and props. Import the reviewed cue file with:

```bash
essay cues import <project-dir> --from reviewed-cues.json
```

### 4. Validate and plan frames

```bash
essay validate <project-dir>
essay plan <project-dir>
```

The plan computes for every cue:

```text
keywordFrame = round(start * fps)
visualStartFrame = max(0, keywordFrame - leadFrames)
durationInFrames = max(1, round(end * fps) - visualStartFrame)
```

Inspect `reports/validation.md` and `reports/render-plan.md`. Resolve errors and material warnings. For keyframe-level alignment rules and the cue schema, read [references/cue-schema.md](references/cue-schema.md).

### 5. Preview and human review

```bash
cd <project-dir>
npm install
cd <skill-or-workspace>
essay render <project-dir> --preview --seconds 30
```

Review the preview before full rendering. Check: keyword onset alignment, presenter/backplate separation, screenshot legibility, caption overlap, animation over-activity, and semantic correctness. Adjust `cues.json`, not the Remotion timeline by hand, unless a reusable template change is genuinely required.

### 6. Render, QA, and export

```bash
essay render <project-dir>
essay qa <project-dir>
essay export <project-dir>
```

`essay export` creates `output/episode-final.mp4` with loudness normalization when audio is present and can also create a vertical version. Report actual file paths and any remaining QA warnings.

## CLI command map

| Command | Purpose |
|---|---|
| `essay doctor` | Check Node, ffmpeg/ffprobe, Python, faster-whisper |
| `essay init <dir>` | Create project, Remotion starter, sample cues, asset folders |
| `essay ingest <dir> --voice/--presenter/--bgm` | Copy media into `public/assets` and register paths |
| `essay transcribe <dir>` | Word-level transcription JSON + SRT |
| `essay cues auto <dir>` | Draft cues from ASR segments |
| `essay cues import <dir> --from <file>` | Import reviewed cues |
| `essay validate <dir>` | Check schema, timing, modules, assets, overlaps, gaps |
| `essay plan <dir>` | Compute frame timings and `public/render-props.json` |
| `essay render <dir> [--preview]` | Render full episode or preview via Remotion |
| `essay qa <dir> [--video <file>]` | Check cues, ffprobe metadata, black segments |
| `essay export <dir>` | Loudness normalization, final MP4, vertical export |

Environment overrides: `ESSAY_NODE`, `ESSAY_FFMPEG`, `ESSAY_FFPROBE`, `ESSAY_PYTHON`, `ESSAY_PYDEPS`, `ESSAY_MODEL_DIR`, `ESSAY_REMOTION_BIN`, `ESSAY_BROWSER_EXECUTABLE`.

## Module selection

Read [references/visual-grammar.md](references/visual-grammar.md) before assigning modules. Default mapping:

- thesis/keyword -> `keyword_backplate` or `quote_card`
- chapter turn -> `chapter_card`
- website/data/UI proof -> `screenshot_window` or `browser_window`
- comparison -> `ranking_card` or `chart_card`
- causal method -> `flow_diagram`
- atmosphere or scene -> `broll`
- ready-made transparent layout -> `custom_image`

Every `screenshot_window`, `browser_window`, `broll`, or `custom_image` cue requires an existing asset under `public/`. `ranking_card`, `chart_card`, and `flow_diagram` render from `props.items`, `props.bars`/`values`, and `props.steps`.

## Handoff and quality boundary

When complete, report:

- project directory and `cues.json`;
- validation errors/warnings;
- preview or final render path;
- QA report path;
- unresolved factual, asset, copyright, or timing issues.

A technically valid render is not automatically publishable. The operator remains responsible for thesis quality, truth, rights, platform compliance, and final editorial judgment.
