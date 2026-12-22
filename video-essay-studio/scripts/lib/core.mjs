import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const VERSION = '0.1.0';
export const SKILL_ROOT = path.resolve(__dirname, '..', '..');
export const STARTER_DIR = path.join(SKILL_ROOT, 'assets', 'remotion-starter');
export const TRANSCRIBE_SCRIPT = path.join(SKILL_ROOT, 'scripts', 'transcribe.py');

export const MODULE_TYPES = new Set([
  'base_loop', 'keyword_backplate', 'screenshot_window', 'ranking_card',
  'chart_card', 'flow_diagram', 'quote_card', 'browser_window',
  'broll', 'chapter_card', 'custom_image',
]);

export const ASSET_REQUIRED_MODULES = new Set([
  'screenshot_window', 'browser_window', 'broll', 'custom_image',
]);

export function parseCli(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') { flags.help = true; continue; }
    if (arg === '-v' || arg === '--version') { flags.version = true; continue; }
    if (arg.startsWith('--')) {
      const key = arg.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) { flags[key] = next; i += 1; }
      else flags[key] = true;
      continue;
    }
    positionals.push(arg);
  }
  return {positionals, flags};
}

export function log(message = '') { console.log(message); }
export function warn(message) { console.warn(`Warning: ${message}`); }
export function fail(message) { throw new Error(message); }

export function readJson(filePath) {
  try { return JSON.parse(fs.readFileSync(filePath, 'utf8')); }
  catch (error) { fail(`Cannot read JSON: ${filePath}\n${error.message}`); }
}

export function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), {recursive: true});
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

export function writeText(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), {recursive: true});
  fs.writeFileSync(filePath, value, 'utf8');
}

export function toNumber(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}
export function toInt(value, fallback) { return Math.round(toNumber(value, fallback)); }
export function normalizePublicRel(value) {
  if (!value) return null;
  return String(value).replace(/\\/g, '/').replace(/^\.\//, '').replace(/^public\//, '');
}
export function isRemote(value) { return /^https?:\/\//i.test(String(value || '')); }
export function publicAssetPath(projectDir, relativeAsset) {
  const rel = normalizePublicRel(relativeAsset);
  if (!rel || isRemote(rel)) return null;
  return path.join(projectDir, 'public', rel);
}
export function ensureDir(dir) { fs.mkdirSync(dir, {recursive: true}); }
export function copyDirContents(src, dst) {
  fs.mkdirSync(dst, {recursive: true});
  for (const entry of fs.readdirSync(src, {withFileTypes: true})) {
    const source = path.join(src, entry.name);
    const target = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDirContents(source, target);
    else fs.copyFileSync(source, target);
  }
}

export function loadProject(projectDirArg) {
  if (!projectDirArg) fail('Missing project directory.');
  const dir = path.resolve(projectDirArg);
  const projectPath = path.join(dir, 'project.json');
  if (!fs.existsSync(projectPath)) fail(`Not a video-essay project: ${dir}`);
  const project = readJson(projectPath);
  const cuesPath = path.join(dir, 'cues.json');
  const cuesDoc = fs.existsSync(cuesPath) ? readJson(cuesPath) : {schemaVersion: 1, cues: []};
  return {dir, projectPath, project, cuesPath, cuesDoc};
}

export function normalizeCue(cue, index) {
  const source = cue && typeof cue === 'object' ? cue : {};
  const moduleName = source.module || source.type || 'keyword_backplate';
  const start = toNumber(source.start ?? source.in, 0);
  const end = toNumber(source.end ?? source.out, start + 1);
  return {
    ...source,
    id: String(source.id || `C${String(index + 1).padStart(3, '0')}`),
    section: source.section || 'main',
    start, end,
    spoken: source.spoken || '',
    trigger: source.trigger ?? source.trigger_keyword ?? '',
    module: moduleName,
    asset: normalizePublicRel(source.asset),
    props: source.props && typeof source.props === 'object' ? source.props : {},
    caption_zh: source.caption_zh ?? source.captionZh ?? source.spoken ?? '',
    caption_en: source.caption_en ?? source.captionEn ?? '',
    enter: source.enter || 'slide_up',
    enterFrames: toInt(source.enterFrames ?? source.enter_frames, 8),
    leadFrames: toInt(source.leadFrames ?? source.lead_frames, 8),
    emphasis: source.emphasis || '',
    exit: source.exit || 'cut',
    sfx: source.sfx || '',
    sfxAsset: normalizePublicRel(source.sfxAsset ?? source.sfx_asset),
    source: source.source || '',
    notes: source.notes || '',
  };
}

export function sampleCues(durationSeconds) {
  const total = Math.max(4, Math.min(24, durationSeconds));
  const cuts = [0, 0.18, 0.42, 0.68, 0.86, 1].map((r) => Number((total * r).toFixed(3)));
  return [
    {
      id: 'C001', section: 'hook', start: cuts[0], end: cuts[1],
      spoken: '开场先提出一个反常识判断。', trigger: '反常识', module: 'chapter_card',
      props: {number: '01', title: '反常识钩子', subtitle: '一句话抛出冲突'},
      caption_zh: '先抛出一个反常识判断', caption_en: 'Start with a counterintuitive claim',
      enterFrames: 8, leadFrames: 8,
    },
    {
      id: 'C002', section: 'concept', start: cuts[1], end: cuts[2],
      spoken: '把核心关键词做成背板大字。', trigger: '核心关键词', module: 'keyword_backplate',
      props: {text: '核心关键词', accent: '#FFD43B', kicker: 'KEY IDEA'},
      caption_zh: '把核心关键词做成视觉中心', caption_en: 'Turn the key phrase into the visual anchor',
      enterFrames: 8, leadFrames: 8, emphasis: 'underline_expand',
    },
    {
      id: 'C003', section: 'evidence', start: cuts[2], end: cuts[3],
      spoken: '一张图只证明一个结论。', trigger: '一张图', module: 'chart_card',
      props: {title: '一张图只证明一个结论', bars: [{label: '传统方式', value: 68}, {label: '新方式', value: 31}], accent: '#4DE1FF'},
      caption_zh: '一张图只证明一个结论', caption_en: 'One chart should prove one point',
      enterFrames: 10, leadFrames: 10,
    },
    {
      id: 'C004', section: 'framework', start: cuts[3], end: cuts[4],
      spoken: '把方法拆成三个连续步骤。', trigger: '三个步骤', module: 'flow_diagram',
      props: {title: '三步结构', steps: ['观察现象', '解释机制', '给出行动'], accent: '#A78BFA'},
      caption_zh: '把方法拆成三个连续步骤', caption_en: 'Break the method into three steps',
      enterFrames: 8, leadFrames: 8,
    },
    {
      id: 'C005', section: 'quote', start: cuts[4], end: cuts[5],
      spoken: '最后用一句能被记住的话收束。', trigger: '收束', module: 'quote_card',
      props: {text: '工具有价，判断无价', accent: '#FFD43B', label: 'TAKEAWAY'},
      caption_zh: '工具有价，判断无价', caption_en: 'Tools have a price; judgment is priceless',
      enterFrames: 8, leadFrames: 8, emphasis: 'underline_expand',
    },
  ];
}

export function runCommand(command, args, options = {}) {
  return spawnSync(command, args, {
    stdio: options.stdio || 'inherit',
    cwd: options.cwd,
    env: {...process.env, ...(options.env || {})},
    encoding: options.encoding || 'utf8',
    shell: options.shell || false,
  });
}

export function commandPath(name) {
  const envName = name.toUpperCase().replace(/[^A-Z0-9]/g, '_');
  return process.env[`ESSAY_${envName}`] || name;
}

export function validateProject(dir) {
  const projectPath = path.join(dir, 'project.json');
  const cuesPath = path.join(dir, 'cues.json');
  const errors = [];
  const warnings = [];
  const infos = [];
  if (!fs.existsSync(projectPath)) fail(`Missing project.json in ${dir}`);
  const project = readJson(projectPath);
  for (const key of ['title', 'fps', 'width', 'height', 'durationSeconds']) {
    if (project[key] === undefined || project[key] === null || project[key] === '') errors.push(`project.json: missing ${key}`);
  }
  const fps = toNumber(project.fps, 30);
  const durationSeconds = toNumber(project.durationSeconds, 0);
  if (fps <= 0) errors.push('project.json: fps must be > 0');
  if (durationSeconds <= 0) errors.push('project.json: durationSeconds must be > 0');

  let cues = [];
  if (!fs.existsSync(cuesPath)) errors.push('Missing cues.json');
  else {
    const doc = readJson(cuesPath);
    const raw = Array.isArray(doc) ? doc : doc.cues;
    if (!Array.isArray(raw)) errors.push('cues.json must contain a cues array');
    else cues = raw.map(normalizeCue);
  }
  if (!cues.length) warnings.push('cues.json has no cues');

  const seenIds = new Set();
  const timeline = [];
  for (const cue of cues) {
    const prefix = `cue ${cue.id}`;
    if (seenIds.has(cue.id)) errors.push(`${prefix}: duplicate id`);
    seenIds.add(cue.id);
    if (!Number.isFinite(cue.start) || !Number.isFinite(cue.end)) errors.push(`${prefix}: start/end must be numbers`);
    if (cue.start < 0) errors.push(`${prefix}: start must be >= 0`);
    if (cue.end <= cue.start) errors.push(`${prefix}: end must be > start`);
    if (durationSeconds > 0 && cue.end > durationSeconds + 0.05) errors.push(`${prefix}: end ${cue.end}s exceeds project duration ${durationSeconds}s`);
    if (!MODULE_TYPES.has(cue.module)) errors.push(`${prefix}: unknown module "${cue.module}"`);
    if (cue.leadFrames < 0 || cue.leadFrames > 60) errors.push(`${prefix}: leadFrames must be 0-60`);
    if (cue.leadFrames > 12) warnings.push(`${prefix}: leadFrames=${cue.leadFrames} is long; check whether the visual appears too early`);
    if (cue.enterFrames < 1 || cue.enterFrames > 60) errors.push(`${prefix}: enterFrames must be 1-60`);
    if (cue.end - cue.start > 8) warnings.push(`${prefix}: duration ${(cue.end - cue.start).toFixed(2)}s is long for a single visual block`);
    if (cue.end - cue.start < 0.8) warnings.push(`${prefix}: duration ${(cue.end - cue.start).toFixed(2)}s is very short`);
    if (!cue.trigger && ['keyword_backplate', 'ranking_card', 'chart_card', 'screenshot_window', 'flow_diagram'].includes(cue.module)) warnings.push(`${prefix}: missing trigger keyword`);
    if (ASSET_REQUIRED_MODULES.has(cue.module) && !cue.asset && !isRemote(cue.asset)) errors.push(`${prefix}: module "${cue.module}" requires asset`);
    if (cue.asset && !isRemote(cue.asset)) {
      const assetPath = publicAssetPath(dir, cue.asset);
      if (!fs.existsSync(assetPath)) errors.push(`${prefix}: asset not found: public/${cue.asset}`);
    }
    if (cue.sfxAsset && !isRemote(cue.sfxAsset)) {
      const sfxPath = publicAssetPath(dir, cue.sfxAsset);
      if (!fs.existsSync(sfxPath)) errors.push(`${prefix}: sfx asset not found: public/${cue.sfxAsset}`);
    }
    if (cue.module === 'ranking_card' && !(cue.props.items || cue.props.rows)) warnings.push(`${prefix}: ranking_card has no props.items/rows; a text-only fallback will render`);
    if (cue.module === 'chart_card' && !(cue.props.bars || cue.props.values)) warnings.push(`${prefix}: chart_card has no props.bars/values; a text-only fallback will render`);
    if (cue.module === 'flow_diagram' && !Array.isArray(cue.props.steps)) warnings.push(`${prefix}: flow_diagram has no props.steps array`);

    const keywordFrame = Math.round(cue.start * fps);
    const visualStartFrame = Math.max(0, keywordFrame - cue.leadFrames);
    const endFrame = Math.round(cue.end * fps);
    const durationInFrames = Math.max(1, endFrame - visualStartFrame);
    timeline.push({...cue, keywordFrame, visualStartFrame, endFrame, durationInFrames});
  }

  const sorted = [...timeline].sort((a, b) => a.start - b.start);
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = sorted[i - 1];
    const current = sorted[i];
    if (prev.allowOverlap && current.allowOverlap) continue;
    if (current.start < prev.end - 0.02) warnings.push(`overlap: ${prev.id} (${prev.end}s) and ${current.id} (${current.start}s)`);
  }
  if (sorted.length) {
    if (sorted[0].start > 1.5) warnings.push(`first cue starts at ${sorted[0].start}s; hook should normally start at 0s`);
    for (let i = 1; i < sorted.length; i += 1) {
      const gap = sorted[i].start - sorted[i - 1].end;
      if (gap > 3) warnings.push(`gap: ${gap.toFixed(2)}s between ${sorted[i - 1].id} and ${sorted[i].id}`);
    }
    if (durationSeconds > 0 && durationSeconds - sorted[sorted.length - 1].end > 2) warnings.push(`cues end at ${sorted[sorted.length - 1].end}s, before project duration ${durationSeconds}s`);
  }
  return {dir, project, cues, timeline, errors, warnings, infos};
}

export function renderValidationMarkdown(result) {
  const lines = [];
  lines.push('# Validation Report\n');
  lines.push(`- Project: ${result.project.title}`);
  lines.push(`- Errors: ${result.errors.length}`);
  lines.push(`- Warnings: ${result.warnings.length}`);
  lines.push(`- Cues: ${result.cues.length}\n`);
  if (result.errors.length) {
    lines.push('## Errors\n');
    for (const e of result.errors) lines.push(`- ${e}`);
    lines.push('');
  }
  if (result.warnings.length) {
    lines.push('## Warnings\n');
    for (const w of result.warnings) lines.push(`- ${w}`);
    lines.push('');
  }
  lines.push('## Timeline\n');
  lines.push('| Cue | Start | End | Keyword Frame | Visual Start | Frames | Module | Trigger |');
  lines.push('|---|---:|---:|---:|---:|---:|---|---|');
  for (const c of result.timeline) {
    lines.push(`| ${c.id} | ${c.start.toFixed(2)}s | ${c.end.toFixed(2)}s | ${c.keywordFrame} | ${c.visualStartFrame} | ${c.durationInFrames} | ${c.module} | ${c.trigger || ''} |`);
  }
  return `${lines.join('\n')}\n`;
}

export function writeValidationReport(result) {
  writeJson(path.join(result.dir, 'reports', 'validation.json'), {
    project: result.project.title, errors: result.errors, warnings: result.warnings, timeline: result.timeline,
  });
  writeText(path.join(result.dir, 'reports', 'validation.md'), renderValidationMarkdown(result));
}

export function buildRenderProps(result) {
  const {project, timeline} = result;
  const fps = toNumber(project.fps, 30);
  const cues = timeline.map((cue) => {
    const {keywordFrame, visualStartFrame, endFrame, durationInFrames, ...rest} = cue;
    return {...rest, keywordFrame, visualStartFrame, endFrame, durationInFrames};
  });
  return {
    schemaVersion: 1,
    title: project.title,
    fps,
    width: toInt(project.width, 1920),
    height: toInt(project.height, 1080),
    durationInFrames: Math.round(toNumber(project.durationSeconds, 240) * fps),
    presenter: normalizePublicRel(project.presenter),
    audio: {
      voice: normalizePublicRel(project.audio?.voice),
      bgm: normalizePublicRel(project.audio?.bgm),
      voiceVolume: toNumber(project.audio?.voiceVolume, 1),
      bgmVolume: toNumber(project.audio?.bgmVolume, 0.12),
    },
    captions: project.captions || {zh: true, en: true},
    theme: project.theme || {background: '#080D14', foreground: '#F4F1EA', accent: '#FFD43B', muted: '#93A4B8'},
    cues,
  };
}

export function renderPlanMarkdown(renderProps) {
  const lines = [];
  lines.push('# Render Plan\n');
  lines.push(`- Title: ${renderProps.title}`);
  lines.push(`- Format: ${renderProps.width}x${renderProps.height} @ ${renderProps.fps}fps`);
  lines.push(`- Duration: ${renderProps.durationInFrames} frames (${(renderProps.durationInFrames / renderProps.fps).toFixed(2)}s)`);
  lines.push(`- Presenter: ${renderProps.presenter || 'none'}`);
  lines.push(`- Voice: ${renderProps.audio.voice || 'none'}`);
  lines.push(`- BGM: ${renderProps.audio.bgm || 'none'}\n`);
  lines.push('| Cue | Start Frame | Keyword Frame | End Frame | Frames | Module | Text / Asset |');
  lines.push('|---|---:|---:|---:|---:|---|---|');
  for (const c of renderProps.cues) {
    const label = c.props?.text || (c.asset ? `public/${c.asset}` : '');
    lines.push(`| ${c.id} | ${c.visualStartFrame} | ${c.keywordFrame} | ${c.endFrame} | ${c.durationInFrames} | ${c.module} | ${String(label).replace(/\|/g, '/')} |`);
  }
  return `${lines.join('\n')}\n`;
}

export function probeVideo(videoPath, ffprobe = commandPath('ffprobe')) {
  const result = runCommand(
    ffprobe,
    ['-v', 'error', '-show_entries', 'format=duration,size,bit_rate:stream=index,codec_type,codec_name,width,height,r_frame_rate', '-of', 'json', videoPath],
    {stdio: 'pipe', encoding: 'utf8'},
  );
  let probeError = result.error?.message || '';
  if (result.status === 0 && result.stdout) {
    try {
      const data = JSON.parse(result.stdout);
      const streams = data.streams || [];
      return {
        ok: true,
        duration: toNumber(data.format?.duration, 0),
        sizeBytes: toNumber(data.format?.size, 0),
        bitRate: toNumber(data.format?.bit_rate, 0),
        video: streams.find((s) => s.codec_type === 'video') || null,
        audio: streams.find((s) => s.codec_type === 'audio') || null,
      };
    } catch (error) {
      probeError = `Cannot parse ffprobe JSON: ${error.message}`;
    }
  } else if (!probeError) {
    probeError = (result.stderr || '').trim() || `ffprobe exited ${result.status}`;
  }

  // Fallback for minimal ffmpeg builds that do not ship ffprobe.
  const fallback = runCommand(commandPath('ffmpeg'), ['-hide_banner', '-i', videoPath], {stdio: 'pipe', encoding: 'utf8'});
  if (!fallback.error && fallback.stderr) {
    const text = String(fallback.stderr);
    const durationMatch = /Duration:\s*(\d+):(\d+):([\d.]+)/.exec(text);
    const duration = durationMatch
      ? Number(durationMatch[1]) * 3600 + Number(durationMatch[2]) * 60 + Number(durationMatch[3])
      : 0;
    const videoLine = (text.match(/Stream #.*Video:\s*([^\r\n]+)/) || [])[1] || '';
    const audioLine = (text.match(/Stream #.*Audio:\s*([^\r\n]+)/) || [])[1] || '';
    const resolution = /(\d{2,5})x(\d{2,5})/.exec(videoLine);
    const videoCodec = /^([^,\s]+)/.exec(videoLine)?.[1] || 'unknown';
    const audioCodec = /^([^,\s]+)/.exec(audioLine)?.[1] || 'unknown';
    return {
      ok: true,
      fallback: true,
      duration,
      sizeBytes: 0,
      bitRate: 0,
      video: videoLine ? {codec_type: 'video', codec_name: videoCodec, width: resolution ? Number(resolution[1]) : 0, height: resolution ? Number(resolution[2]) : 0} : null,
      audio: audioLine ? {codec_type: 'audio', codec_name: audioCodec} : null,
    };
  }
  return {ok: false, error: probeError || fallback.error?.message || 'No ffprobe or ffmpeg available'};
}

export function detectBlackSegments(videoPath, ffmpeg = commandPath('ffmpeg')) {
  const result = runCommand(
    ffmpeg,
    ['-hide_banner', '-nostats', '-i', videoPath, '-vf', 'blackdetect=d=0.1:pix_th=0.10', '-an', '-f', 'null', '-'],
    {stdio: 'pipe', encoding: 'utf8'},
  );
  if (result.error) return {ok: false, error: result.error.message, segments: []};
  const text = `${result.stderr || ''}\n${result.stdout || ''}`;
  const segments = [];
  const re = /black_start:([\d.]+)\s+black_end:([\d.]+)\s+black_duration:([\d.]+)/g;
  let match;
  while ((match = re.exec(text))) segments.push({start: Number(match[1]), end: Number(match[2]), duration: Number(match[3])});
  return {ok: true, segments};
}
