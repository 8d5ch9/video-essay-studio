# Cue Sheet Schema and Frame Math

`cues.json` is the production source of truth. It may be either an array or an object with a `cues` array.

```json
{
  "schemaVersion": 1,
  "notes": "",
  "cues": [
    {
      "id": "C005",
      "section": "mechanism",
      "start": 24.8,
      "end": 32.8,
      "spoken": "完整口播句",
      "trigger": "普通博主",
      "module": "keyword_backplate",
      "asset": null,
      "props": {
        "text": "普通博主",
        "accent": "#FFD43B",
        "kicker": "KEY IDEA"
      },
      "caption_zh": "普通博主",
      "caption_en": "An ordinary creator",
      "enter": "slide_up",
      "enterFrames": 8,
      "leadFrames": 8,
      "emphasis": "underline_expand",
      "exit": "cut",
      "sfx": "click_light",
      "sfxAsset": null,
      "source": "",
      "allowOverlap": false
    }
  ]
}
```

## Core fields

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Unique cue identifier |
| `section` | recommended | Narrative section: hook, mechanism, evidence, conclusion |
| `start` / `end` | yes | Semantic block bounds in seconds from the locked voiceover |
| `spoken` | recommended | Exact spoken text for human review and caption fallback |
| `trigger` | recommended | Keyword whose onset should align with the main visual |
| `module` | yes | Remotion visual module |
| `asset` | conditional | Path relative to `public/`, e.g. `assets/screenshots/page.png` |
| `props` | recommended | Module-specific text, numbers, bars, items, steps, colors |
| `caption_zh` / `caption_en` | recommended | Display captions |
| `enter` | optional | `slide_up`, `slide_left`, `scale_in`, `wipe_left`, or custom component behavior |
| `enterFrames` | optional | Entrance duration, default 8 frames |
| `leadFrames` | optional | Frames the visual begins before keyword onset, default 8 |
| `allowOverlap` | optional | Set true only for intentional layered callouts, not full-screen modules |
| `source` | recommended | Source/date label for evidence visuals |
| `sfxAsset` | optional | SFX file relative to `public/` |

## Frame math

```text
keywordFrame     = round(start * fps)
visualStartFrame = max(0, keywordFrame - leadFrames)
endFrame         = round(end * fps)
durationInFrames = max(1, endFrame - visualStartFrame)
```

At 30fps, 1 frame is 33.3ms. At 25fps, 1 frame is 40ms.

### Lead-frame rules

- Large module change or animation: `leadFrames` = `enterFrames`, typically 6-10 frames.
- Small callout/highlight: 0-3 frames.
- Multiple substeps: bind each step to its sub-keyword; do not unroll everything at the first word.
- Hold the current visual through silence unless the editor is intentionally making a beat transition.
- Sync to semantic speech, not BGM beats.

## Module-specific props

- `keyword_backplate`: `text`, `accent`, `kicker`, optional `subtitle`.
- `screenshot_window`: asset; `title`, `kicker`, `windowTitle`, optional `source`.
- `ranking_card`: `title`, `items` or `rows` as `[{label, value}]`, `highlightIndex`.
- `chart_card`: `title`, `bars` as `[{label, value}]` or `values` as number array, `highlightIndex`.
- `flow_diagram`: `title`, `steps` as strings or `[{title, detail}]`.
- `quote_card`: `text`, `label`, `accent`.
- `browser_window`: asset; `title`, `url`, optional `step`; screenshot or video.
- `chapter_card`: `number`, `title`, `subtitle`, `kicker`.
- `broll`: asset; `text`, `label`.
- `custom_image`: asset only.
- `base_loop`: no content; usually rendered globally, not as a cue.

## Validation expectations

- Errors block preview/render: missing assets, invalid modules, bad timing, duplicate IDs, out-of-range specs.
- Warnings require review but do not always block rendering: long blocks, gaps, overlap, weak trigger/props, short cues.
- Do not silence a warning by deleting evidence or fabricating props. Fix the cue structure.
