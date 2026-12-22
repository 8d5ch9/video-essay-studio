import fs from 'node:fs';
import path from 'node:path';
import {
  STARTER_DIR, TRANSCRIBE_SCRIPT, copyDirContents, ensureDir, fail, loadProject,
  log, normalizeCue, normalizePublicRel, readJson, runCommand, sampleCues,
  toInt, toNumber, writeJson, writeText,
} from './core.mjs';

export function cmdInit(positionals, flags) {
  const targetArg = positionals[1];
  if (!targetArg) fail('Usage: essay init <project-dir> [--title "..."] [--fps 30] [--width 1920] [--height 1080] [--duration 240] [--force]');
  const dir = path.resolve(targetArg);
  if (fs.existsSync(dir) && fs.readdirSync(dir).length > 0 && !flags.force) {
    fail(`Target directory is not empty: ${dir}\nUse --force to overwrite generated project files.`);
  }
  if (!fs.existsSync(STARTER_DIR)) fail(`Remotion starter is missing: ${STARTER_DIR}`);

  ensureDir(dir);
  copyDirContents(STARTER_DIR, dir);
  for (const sub of ['backplates', 'screenshots', 'rankings', 'charts', 'quotes', 'overlays', 'videos', 'audio', 'subtitles']) {
    ensureDir(path.join(dir, 'public', 'assets', sub));
  }
  ensureDir(path.join(dir, 'output'));
  ensureDir(path.join(dir, 'reports'));

  const fps = toInt(flags.fps, 30);
  const width = toInt(flags.width, 1920);
  const height = toInt(flags.height, 1080);
  const durationSeconds = toNumber(flags.duration, 240);
  if (fps <= 0 || width <= 0 || height <= 0 || durationSeconds <= 0) fail('fps, width, height, and duration must be positive.');

  const project = {
    schemaVersion: 1,
    title: String(flags.title || path.basename(dir)),
    slug: path.basename(dir).replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'episode',
    fps, width, height, durationSeconds,
    durationInFrames: Math.round(durationSeconds * fps),
    presenter: null,
    audio: {voice: null, bgm: null, voiceVolume: 1, bgmVolume: 0.12},
    captions: {zh: true, en: true},
    theme: {background: '#080D14', foreground: '#F4F1EA', accent: '#FFD43B', muted: '#93A4B8'},
    createdAt: new Date().toISOString(),
  };

  const cues = sampleCues(durationSeconds);
  writeJson(path.join(dir, 'project.json'), project);
  writeJson(path.join(dir, 'cues.json'), {
    schemaVersion: 1,
    notes: 'Starter cues. Replace with a cue sheet derived from the locked voiceover. Run `essay validate` after editing.',
    cues,
  });
  writeText(
    path.join(dir, 'script.md'),
    `# ${project.title}\n\n## Locked voiceover\n\nPaste the final voiceover here after the script is approved. Do not generate final cues from an unlocked draft.\n\n## Beat notes\n\n- 00:00 Hook\n- Explain the mechanism\n- Show evidence\n- Close with a memorable takeaway\n`,
  );

  log(`Created project: ${dir}`);
  log(`Title: ${project.title}`);
  log(`Format: ${width}x${height} @ ${fps}fps, ${durationSeconds}s (${project.durationInFrames} frames)`);
  log(`Sample cues: 0-${Math.min(24, durationSeconds)}s (replace before production)`);
  log('');
  log('Next:');
  log(`  essay ingest "${dir}" --voice path/to/voice.wav --presenter path/to/presenter.webm`);
  log(`  essay transcribe "${dir}"`);
  log(`  essay validate "${dir}"`);
  log(`  cd "${dir}" && npm install`);
  log(`  essay render "${dir}" --preview`);
  return 0;
}

function ingestFile(projectDir, sourcePath, subdir, fixedBaseName) {
  if (!sourcePath) return null;
  const src = path.resolve(String(sourcePath));
  if (!fs.existsSync(src)) fail(`File not found: ${src}`);
  const ext = path.extname(src).toLowerCase();
  const destDir = path.join(projectDir, 'public', 'assets', subdir);
  ensureDir(destDir);
  const destName = `${fixedBaseName}${ext}`;
  const dest = path.join(destDir, destName);
  if (path.resolve(src) !== path.resolve(dest)) fs.copyFileSync(src, dest);
  return `assets/${subdir}/${destName}`;
}

export function cmdIngest(positionals, flags) {
  const {dir, projectPath, project} = loadProject(positionals[1]);
  let changed = false;
  if (flags.voice) {
    project.audio = project.audio || {};
    project.audio.voice = ingestFile(dir, flags.voice, 'audio', 'voice');
    changed = true;
  }
  if (flags.bgm) {
    project.audio = project.audio || {};
    project.audio.bgm = ingestFile(dir, flags.bgm, 'audio', 'bgm');
    changed = true;
  }
  if (flags.presenter) {
    project.presenter = ingestFile(dir, flags.presenter, 'videos', 'presenter');
    changed = true;
  }
  if (!changed) fail('Nothing to ingest. Use --voice, --bgm, or --presenter.');
  writeJson(projectPath, project);
  log(`Ingested assets into ${dir}`);
  if (project.audio?.voice) log(`  voice:     public/${project.audio.voice}`);
  if (project.audio?.bgm) log(`  bgm:       public/${project.audio.bgm}`);
  if (project.presenter) log(`  presenter: public/${project.presenter}`);
  return 0;
}

function findVoice(projectDir, project, explicitInput) {
  if (explicitInput) {
    const p = path.resolve(String(explicitInput));
    if (!fs.existsSync(p)) fail(`Voice input not found: ${p}`);
    return p;
  }
  const direct = project.audio?.voice ? path.join(projectDir, 'public', normalizePublicRel(project.audio.voice)) : null;
  if (direct && fs.existsSync(direct)) return direct;
  const audioDir = path.join(projectDir, 'public', 'assets', 'audio');
  if (fs.existsSync(audioDir)) {
    const found = fs.readdirSync(audioDir).find((name) => /^voice\.(wav|mp3|m4a|aac|flac|ogg|mp4|mov)$/i.test(name));
    if (found) return path.join(audioDir, found);
  }
  fail('No voice file found. Run `essay ingest <project> --voice <file>` first.');
}

export function cmdTranscribe(positionals, flags) {
  const {dir, project} = loadProject(positionals[1]);
  const input = findVoice(dir, project, flags.input);
  const python = String(flags.python || process.env.ESSAY_PYTHON || 'python');
  const output = path.resolve(String(flags.output || path.join(dir, 'transcript.json')));
  const args = [
    TRANSCRIBE_SCRIPT, '--input', input, '--output', output,
    '--model', String(flags.model || 'small'),
    '--language', String(flags.language || 'zh'),
  ];
  const depsDir = flags.depsDir || process.env.ESSAY_PYDEPS;
  if (depsDir) args.push('--deps-dir', path.resolve(String(depsDir)));
  const modelDir = flags.modelDir || process.env.ESSAY_MODEL_DIR;
  if (modelDir) args.push('--model-dir', path.resolve(String(modelDir)));
  log(`Transcribing: ${input}`);
  const result = runCommand(python, args, {stdio: 'inherit', cwd: dir});
  if (result.error) fail(`Could not start Python (${python}). Set ESSAY_PYTHON or --python.\n${result.error.message}`);
  if (result.status !== 0) fail(`Transcription failed with exit code ${result.status}.`);
  log(`Transcript written: ${output}`);
  log(`Next: essay cues auto "${dir}" --transcript "${output}"`);
  return 0;
}

function buildDraftCuesFromTranscript(transcript) {
  const segments = Array.isArray(transcript.segments) ? transcript.segments : [];
  const flat = [];
  for (const seg of segments) {
    const start = toNumber(seg.start, 0);
    const end = toNumber(seg.end, start);
    const words = Array.isArray(seg.words) ? seg.words : [];
    if (words.length && end - start > 7) {
      let bucket = [];
      let bucketStart = start;
      for (const w of words) {
        bucket.push(w);
        const wEnd = toNumber(w.end, bucketStart);
        if (bucket.length >= 4 && wEnd - bucketStart >= 3.5) {
          flat.push({start: bucketStart, end: wEnd, text: bucket.map((x) => x.word || x.text || '').join('').trim()});
          bucket = [];
          bucketStart = wEnd;
        }
      }
      if (bucket.length) {
        const wEnd = toNumber(bucket[bucket.length - 1].end, bucketStart);
        flat.push({start: bucketStart, end: wEnd, text: bucket.map((x) => x.word || x.text || '').join('').trim()});
      }
    } else if (seg.text) {
      flat.push({start, end: Math.max(end, start + 0.2), text: String(seg.text).trim()});
    }
  }

  const grouped = [];
  let current = null;
  for (const item of flat) {
    if (!current) { current = {...item}; continue; }
    const mergedDuration = item.end - current.start;
    if (mergedDuration <= 6.5 && (current.end - current.start < 3.5 || item.end - current.end < 1.2)) {
      current.end = item.end;
      current.text = `${current.text}${item.text}`;
    } else {
      grouped.push(current);
      current = {...item};
    }
  }
  if (current) grouped.push(current);

  return grouped.map((seg, i) => {
    const clean = seg.text.replace(/\s+/g, ' ').trim();
    const short = clean.replace(/[，。！？、,.!?;；:：]/g, '').slice(0, 8) || `片段${i + 1}`;
    return {
      id: `C${String(i + 1).padStart(3, '0')}`,
      section: 'draft',
      start: Number(seg.start.toFixed(3)),
      end: Number(seg.end.toFixed(3)),
      spoken: clean,
      trigger: short,
      module: 'keyword_backplate',
      asset: null,
      props: {text: short, accent: '#FFD43B'},
      caption_zh: clean,
      caption_en: '',
      enterFrames: 8,
      leadFrames: 8,
      notes: 'Draft from ASR. Reassign module/assets and verify trigger timing.',
    };
  });
}

export function cmdCues(positionals, flags) {
  const action = positionals[1];
  if (!['import', 'auto', 'show'].includes(action)) {
    fail('Usage: essay cues import <project> --from cues.json\n       essay cues auto <project> [--transcript transcript.json]\n       essay cues show <project>');
  }
  const {dir, cuesPath} = loadProject(positionals[2]);
  if (action === 'show') {
    log(JSON.stringify(readJson(cuesPath), null, 2));
    return 0;
  }
  if (action === 'import') {
    if (!flags.from) fail('Missing --from <cues.json>.');
    const incoming = readJson(path.resolve(String(flags.from)));
    const raw = Array.isArray(incoming) ? incoming : incoming.cues;
    if (!Array.isArray(raw)) fail('Cue file must be an array or an object with a cues array.');
    const cues = raw.map(normalizeCue);
    writeJson(cuesPath, {schemaVersion: 1, notes: incoming.notes || '', cues});
    log(`Imported ${cues.length} cues into ${cuesPath}`);
    return {kind: 'validate', projectDir: dir};
  }
  const transcriptPath = path.resolve(String(flags.transcript || path.join(dir, 'transcript.json')));
  if (!fs.existsSync(transcriptPath)) fail(`Transcript not found: ${transcriptPath}`);
  const transcript = readJson(transcriptPath);
  const cues = buildDraftCuesFromTranscript(transcript);
  if (!cues.length) fail('No usable segments found in transcript.');
  writeJson(cuesPath, {
    schemaVersion: 1,
    notes: 'Draft cues generated from ASR. Replace placeholder modules, triggers, captions, and assets before final rendering.',
    cues,
  });
  log(`Generated ${cues.length} draft cues: ${cuesPath}`);
  log('Human/agent review is required before final render.');
  return {kind: 'validate', projectDir: dir};
}
