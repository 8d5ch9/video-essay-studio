import fs from 'node:fs';
import path from 'node:path';
import {
  SKILL_ROOT, STARTER_DIR, TRANSCRIBE_SCRIPT, VERSION, buildRenderProps,
  commandPath, detectBlackSegments, fail, loadProject, log, probeVideo,
  renderPlanMarkdown, runCommand, toInt, toNumber, validateProject,
  writeJson, writeText, writeValidationReport,
} from './core.mjs';

export function cmdValidate(positionals) {
  const {dir} = loadProject(positionals[1]);
  const result = validateProject(dir);
  writeValidationReport(result);
  log(`Validation: ${result.errors.length} error(s), ${result.warnings.length} warning(s)`);
  for (const e of result.errors) log(`  ERROR: ${e}`);
  for (const w of result.warnings) log(`  WARN:  ${w}`);
  log(`Report: ${path.join(dir, 'reports', 'validation.md')}`);
  return result.errors.length ? 1 : 0;
}

export function cmdPlan(positionals) {
  const {dir} = loadProject(positionals[1]);
  const result = validateProject(dir);
  writeValidationReport(result);
  if (result.errors.length) {
    log(`Plan aborted: ${result.errors.length} validation error(s).`);
    for (const e of result.errors) log(`  ERROR: ${e}`);
    return 1;
  }
  const props = buildRenderProps(result);
  writeJson(path.join(dir, 'public', 'render-props.json'), props);
  writeJson(path.join(dir, 'reports', 'render-plan.json'), props);
  writeText(path.join(dir, 'reports', 'render-plan.md'), renderPlanMarkdown(props));
  log(`Plan written: ${path.join(dir, 'public', 'render-props.json')}`);
  log(`Plan report: ${path.join(dir, 'reports', 'render-plan.md')}`);
  log(`Cues: ${props.cues.length}, duration: ${(props.durationInFrames / props.fps).toFixed(2)}s`);
  return 0;
}

function localRemotionInvocation(projectDir) {
  if (process.env.ESSAY_REMOTION_BIN) {
    return {command: process.env.ESSAY_REMOTION_BIN, prefix: [], shell: process.platform === 'win32'};
  }
  const cliEntry = path.join(projectDir, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
  if (fs.existsSync(cliEntry)) {
    return {command: process.execPath, prefix: [cliEntry], shell: false};
  }
  for (const name of ['remotion', 'remotion.cmd']) {
    const binary = path.join(projectDir, 'node_modules', '.bin', name);
    if (fs.existsSync(binary)) {
      return {command: binary, prefix: [], shell: process.platform === 'win32'};
    }
  }
  return null;
}

export function cmdRender(positionals, flags) {
  const {dir, project} = loadProject(positionals[1]);
  const planCode = cmdPlan([null, dir]);
  if (planCode !== 0) return planCode;
  const remotionInvocation = localRemotionInvocation(dir);
  if (!remotionInvocation) {
    log(`Remotion is not installed in this project: ${dir}`);
    log(`Run: cd "${dir}" && npm install`);
    log('Then rerun: essay render <project> [--preview]');
    return 2;
  }
  const fps = toNumber(project.fps, 30);
  const totalFrames = Math.round(toNumber(project.durationSeconds, 240) * fps);
  let outputRel = flags.out ? String(flags.out) : 'output/episode-raw.mp4';
  let frames = flags.frames ? String(flags.frames) : null;
  if (flags.preview) {
    const seconds = toNumber(flags.seconds, 30);
    const previewFrames = Math.max(1, Math.min(totalFrames, Math.round(seconds * fps)));
    frames = `0-${previewFrames - 1}`;
    outputRel = flags.out ? String(flags.out) : `output/preview-${previewFrames / fps}s.mp4`;
  }
  const args = [
    ...remotionInvocation.prefix,
    'render', 'src/index.ts', 'Episode', outputRel,
    '--props=public/render-props.json',
    `--codec=${flags.codec || 'h264'}`,
    `--crf=${flags.crf || '18'}`,
  ];
  if (frames) args.push(`--frames=${frames}`);
  const browserExecutable = flags.browserExecutable || process.env.ESSAY_BROWSER_EXECUTABLE;
  if (browserExecutable) args.push(`--browser-executable=${path.resolve(String(browserExecutable))}`);
  log(`Rendering ${outputRel}${frames ? ` (frames ${frames})` : ''}...`);
  const result = runCommand(remotionInvocation.command, args, {
    cwd: dir, stdio: 'inherit', shell: remotionInvocation.shell,
  });
  if (result.error) fail(`Could not start Remotion: ${result.error.message}`);
  if (result.status !== 0) fail(`Remotion render failed with exit code ${result.status}`);
  log(`Render complete: ${path.join(dir, outputRel)}`);
  return 0;
}

export function cmdQa(positionals, flags) {
  const {dir, project} = loadProject(positionals[1]);
  const result = validateProject(dir);
  writeValidationReport(result);
  const explicitVideo = flags.video ? path.resolve(String(flags.video)) : null;
  const defaultVideo = path.join(dir, 'output', 'episode-raw.mp4');
  const videoPath = explicitVideo || (fs.existsSync(defaultVideo) ? defaultVideo : null);
  const qa = {
    project: project.title,
    validation: {errors: [...result.errors], warnings: [...result.warnings]},
    video: null,
  };
  let hardFailure = result.errors.length > 0;
  if (videoPath) {
    const probe = probeVideo(videoPath);
    if (!probe.ok) {
      qa.video = {path: videoPath, probeOk: false, error: probe.error};
      hardFailure = true;
    } else {
      const black = detectBlackSegments(videoPath);
      qa.video = {
        path: videoPath, probeOk: true, duration: probe.duration,
        sizeBytes: probe.sizeBytes, video: probe.video, audio: probe.audio,
        blackSegments: black.segments,
      };
      if (black.segments.length) qa.validation.warnings.push(`black segments detected: ${black.segments.length}`);
      if (probe.duration <= 0) qa.validation.warnings.push('video duration is zero or unknown');
      if (!probe.audio) qa.validation.warnings.push('video has no audio stream');
      const expected = toNumber(project.durationSeconds, 0);
      if (expected > 0 && Math.abs(probe.duration - expected) > 0.5) {
        qa.validation.warnings.push(`video duration ${probe.duration.toFixed(2)}s differs from project duration ${expected.toFixed(2)}s`);
      }
    }
  }
  writeJson(path.join(dir, 'reports', 'qa.json'), qa);
  const lines = [];
  lines.push('# QA Report\n');
  lines.push(`- Project: ${project.title}`);
  lines.push(`- Validation errors: ${qa.validation.errors.length}`);
  lines.push(`- Validation warnings: ${qa.validation.warnings.length}`);
  lines.push(`- Video: ${qa.video?.path || 'not checked (no output video yet)'}\n`);
  if (qa.video?.probeOk) {
    lines.push('## Video\n');
    lines.push(`- Duration: ${qa.video.duration.toFixed(2)}s`);
    lines.push(`- Resolution: ${qa.video.video?.width || '?'}x${qa.video.video?.height || '?'}`);
    lines.push(`- Video codec: ${qa.video.video?.codec_name || 'none'}`);
    lines.push(`- Audio codec: ${qa.video.audio?.codec_name || 'none'}`);
    lines.push(`- Black segments: ${qa.video.blackSegments.length}\n`);
  }
  if (qa.validation.warnings.length) {
    lines.push('## Warnings\n');
    for (const w of qa.validation.warnings) lines.push(`- ${w}`);
  }
  writeText(path.join(dir, 'reports', 'qa.md'), `${lines.join('\n')}\n`);
  log(`QA complete: ${qa.validation.errors.length} error(s), ${qa.validation.warnings.length} warning(s)`);
  log(`Video checked: ${qa.video?.probeOk ? qa.video.path : 'no'}`);
  log(`Report: ${path.join(dir, 'reports', 'qa.md')}`);
  return hardFailure ? 1 : 0;
}

export function cmdExport(positionals, flags) {
  const {dir} = loadProject(positionals[1]);
  const input = path.resolve(String(flags.input || path.join(dir, 'output', 'episode-raw.mp4')));
  if (!fs.existsSync(input)) fail(`Input video not found: ${input}\nRender first with: essay render <project>`);
  const ffmpeg = commandPath('ffmpeg');
  const ffprobe = commandPath('ffprobe');
  const probe = probeVideo(input, ffprobe);
  if (!probe.ok) fail(`ffprobe failed: ${probe.error}`);
  const finalPath = path.join(dir, 'output', 'episode-final.mp4');
  const useLoudnorm = !flags.noLoudnorm && Boolean(probe.audio);
  if (useLoudnorm) {
    const result = runCommand(ffmpeg, [
      '-y', '-i', input, '-c:v', 'copy',
      '-af', 'loudnorm=I=-14:TP=-1:LRA=11', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', finalPath,
    ], {stdio: 'inherit'});
    if (result.error) fail(`Could not start ffmpeg (${ffmpeg}). Set ESSAY_FFMPEG.\n${result.error.message}`);
    if (result.status !== 0) fail(`ffmpeg loudnorm export failed with exit code ${result.status}`);
    log(`Final export: ${finalPath}`);
  } else if (path.resolve(input) !== path.resolve(finalPath)) {
    const result = runCommand(ffmpeg, ['-y', '-i', input, '-c', 'copy', finalPath], {stdio: 'inherit'});
    if (result.error) fail(`Could not start ffmpeg (${ffmpeg}).\n${result.error.message}`);
    if (result.status !== 0) fail(`ffmpeg remux failed with exit code ${result.status}`);
    log(`Final export: ${finalPath}`);
  } else {
    log(`Input is already final: ${finalPath}`);
  }
  if (!flags.noVertical) {
    const width = toInt(flags.width, 1080);
    const height = toInt(flags.height, 1920);
    const verticalPath = path.join(dir, 'output', `episode-vertical-${width}x${height}.mp4`);
    const filter = `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=black`;
    const result = runCommand(ffmpeg, [
      '-y', '-i', finalPath, '-vf', filter,
      '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-c:a', 'copy', verticalPath,
    ], {stdio: 'inherit'});
    if (result.error) fail(`Could not start ffmpeg for vertical export.\n${result.error.message}`);
    if (result.status !== 0) fail(`ffmpeg vertical export failed with exit code ${result.status}`);
    log(`Vertical export: ${verticalPath}`);
  }
  return 0;
}

function checkTool(command, args = ['-version']) {
  const result = runCommand(command, args, {stdio: 'pipe', encoding: 'utf8'});
  if (result.error || result.status !== 0) {
    return {ok: false, command, error: result.error?.message || (result.stderr || '').trim()};
  }
  const output = `${result.stdout || ''}${result.stderr || ''}`.trim().split(/\r?\n/)[0];
  return {ok: true, command, output};
}

export function cmdDoctor() {
  log(`video-essay-studio ${VERSION}`);
  log(`Skill root: ${SKILL_ROOT}`);
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  log(`[${nodeMajor >= 18 ? 'OK' : 'FAIL'}] Node ${process.versions.node} (need >= 18)`);
  log(`[${fs.existsSync(STARTER_DIR) ? 'OK' : 'FAIL'}] Remotion starter exists`);
  log(`[${fs.existsSync(TRANSCRIBE_SCRIPT) ? 'OK' : 'FAIL'}] Transcribe helper exists`);
  const ffmpeg = checkTool(commandPath('ffmpeg'), ['-version']);
  log(`[${ffmpeg.ok ? 'OK' : 'WARN'}] ffmpeg${ffmpeg.ok ? `: ${ffmpeg.output}` : ' not found (set ESSAY_FFMPEG)'}`);
  const ffprobe = checkTool(commandPath('ffprobe'), ['-version']);
  log(`[${ffprobe.ok ? 'OK' : 'WARN'}] ffprobe${ffprobe.ok ? `: ${ffprobe.output}` : ' not found (set ESSAY_FFPROBE)'}`);
  const python = process.env.ESSAY_PYTHON || 'python';
  const py = checkTool(python, ['--version']);
  log(`[${py.ok ? 'OK' : 'WARN'}] Python${py.ok ? `: ${py.output}` : ` not found (set ESSAY_PYTHON; tried ${python})`}`);
  if (py.ok) {
    const env = {};
    if (process.env.ESSAY_PYDEPS) {
      env.PYTHONPATH = process.env.ESSAY_PYDEPS + (process.env.PYTHONPATH ? `${path.delimiter}${process.env.PYTHONPATH}` : '');
    }
    const fw = runCommand(python, ['-c', 'import faster_whisper; print(faster_whisper.__version__)'], {
      stdio: 'pipe', encoding: 'utf8', env,
    });
    log(`[${fw.status === 0 ? 'OK' : 'WARN'}] faster-whisper${fw.status === 0 ? `: ${String(fw.stdout).trim()}` : ' not installed (pip install faster-whisper)'}`);
  }
  log('[INFO] Remotion is installed per project. After `essay init`, run `npm install` inside the project.');
  return 0;
}
