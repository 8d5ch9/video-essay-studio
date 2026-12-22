# Operator Playbook

## 1. Lock the editorial layer

1. Finalize the thesis, evidence ledger, fact-check, and voiceover.
2. Record or generate the final voice track.
3. Cut filler and repeated takes. This is now the timing master.
4. Export a WAV/MP3 voice track and, if using a real presenter, an alpha-capable presenter track.

Do not cut final cues against a script draft that will still change.

## 2. Set up the project

```bash
essay init <project-dir> --title "Episode title" --duration 240
essay ingest <project-dir> --voice voice.wav --presenter presenter-alpha.webm --bgm bgm.mp3
```

Asset folders under `public/assets/`: `backplates`, `screenshots`, `rankings`, `charts`, `quotes`, `overlays`, `videos`, `audio`, `subtitles`.

Recommended naming:

```text
assets/backplates/BG_keyword_putongbozhu.png
assets/screenshots/SCREEN_ranking_models_top5.png
assets/charts/CHART_market_2026.png
assets/quotes/QUOTE_tool_is_material.png
assets/overlays/OVERLAY_redbox_arrow.png
```

## 3. Generate and edit cues

```bash
essay transcribe <project-dir> --model small --language zh
essay cues auto <project-dir>
```

Then review every cue:

- merge/split into 2-6 second semantic blocks;
- assign the correct module;
- set `trigger` to the exact word whose first syllable should align with the visual;
- set `leadFrames` equal to `enterFrames` for large modules;
- add props (text, ranking items, chart bars, steps, accent colors);
- add `caption_zh`, `caption_en`, and `source`;
- replace generic draft text with verified copy;
- do not mark a completed cue as `allowOverlap` unless it is an intentional small overlay.

Import the reviewed file:

```bash
essay cues import <project-dir> --from reviewed-cues.json
```

## 4. Validate and plan

```bash
essay validate <project-dir>
essay plan <project-dir>
```

Read `reports/validation.md` and `reports/render-plan.md`.

Blocking errors:

- missing asset;
- unknown module;
- end beyond project duration;
- duplicate cue ID;
- invalid lead/enter frames.

Review warnings:

- overlap;
- gap over 3s;
- single cue over 8s;
- no trigger/props;
- cues ending before project duration.

## 5. Install Remotion and preview

Once per project:

```bash
cd <project-dir>
npm install
```

Render a 30-second preview:

```bash
cd <skill-root-or-path-containing-essay-cli>
essay render <project-dir> --preview --seconds 30
```

If Remotion is missing, `essay render` stops and tells you to run `npm install`; it does not silently install packages.

Preview review passes:

1. **Audio-only**: confirm the narrative has clear beats and no dead sections.
2. **Picture-only**: confirm visuals communicate the argument.
3. **Sound-on, normal speed**: check keyword onset alignment, presenter separation, legibility.
4. **Quarter speed around cue points**: check large visual completion at keyword onset and small highlights on emphasis.

Adjust `cues.json` and rerun `essay plan`/`essay render --preview`; do not hand-edit generated `public/render-props.json`.

## 6. Full render and QA

```bash
essay render <project-dir>
essay qa <project-dir>
```

`essay qa` checks cue validation, ffprobe metadata, resolution, duration, audio stream, and black segments. Open `reports/qa.md`.

## 7. FFmpeg delivery

```bash
essay export <project-dir>
```

Default outputs:

- `output/episode-final.mp4`: video copied, audio loudness-normalized to about `-14 LUFS` when audio exists;
- `output/episode-vertical-1080x1920.mp4`: letterboxed vertical version, unless `--no-vertical`.

Custom ratio:

```bash
essay export <project-dir> --width 1080 --height 1920
```

Skip loudnorm or vertical:

```bash
essay export <project-dir> --no-loudnorm --no-vertical
```

## 8. Final editorial gate

Before publishing, a human must verify:

- thesis and claims are accurate and original;
- all evidence sources and dates are visible and current;
- music, images, screenshots, and footage are licensed/permitted;
- presenter/avatar/voice use is consented and platform AI disclosure rules are met;
- captions match the spoken track;
- there is no private data in screen recordings;
- the output has been reviewed on a phone-sized display.
