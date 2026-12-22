#!/usr/bin/env node
import {VERSION, fail, log, parseCli} from './lib/core.mjs';
import {cmdCues, cmdInit, cmdIngest, cmdTranscribe} from './lib/project-commands.mjs';
import {
  cmdDoctor, cmdExport, cmdPlan, cmdQa, cmdRender, cmdValidate,
} from './lib/pipeline-commands.mjs';

function printHelp() {
  log(`video-essay-studio ${VERSION}\n`);
  log('Cue-driven video-essay production: Cue Sheet + Remotion + FFmpeg.\n');
  log('Usage:');
  log('  essay doctor');
  log('  essay init <project-dir> [--title "..."] [--fps 30] [--width 1920] [--height 1080] [--duration 240] [--force]');
  log('  essay ingest <project-dir> --voice <file> [--presenter <file>] [--bgm <file>]');
  log('  essay transcribe <project-dir> [--input <voice>] [--model small] [--language zh] [--python <python>] [--deps-dir <dir>]');
  log('  essay cues import <project-dir> --from <cues.json>');
  log('  essay cues auto <project-dir> [--transcript transcript.json]');
  log('  essay cues show <project-dir>');
  log('  essay validate <project-dir>');
  log('  essay plan <project-dir>');
  log('  essay render <project-dir> [--preview] [--seconds 30] [--frames 0-899] [--out output/file.mp4]');
  log('  essay qa <project-dir> [--video output/file.mp4]');
  log('  essay export <project-dir> [--input output/episode-raw.mp4] [--no-loudnorm] [--no-vertical] [--width 1080 --height 1920]\n');
  log('Core rule: lock the voiceover, align cues to word timestamps, validate, preview, review, then render.');
}

function main() {
  const {positionals, flags} = parseCli(process.argv.slice(2));
  if (flags.version) {
    log(VERSION);
    return 0;
  }
  const command = positionals[0];
  if (!command || command === 'help' || flags.help) {
    printHelp();
    return 0;
  }
  switch (command) {
    case 'doctor': return cmdDoctor();
    case 'init': return cmdInit(positionals, flags);
    case 'ingest': return cmdIngest(positionals, flags);
    case 'transcribe': return cmdTranscribe(positionals, flags);
    case 'cues': {
      const result = cmdCues(positionals, flags);
      if (result && result.kind === 'validate') return cmdValidate([null, result.projectDir]);
      return result ?? 0;
    }
    case 'validate': return cmdValidate(positionals, flags);
    case 'plan': return cmdPlan(positionals, flags);
    case 'render': return cmdRender(positionals, flags);
    case 'qa': return cmdQa(positionals, flags);
    case 'export': return cmdExport(positionals, flags);
    default: fail(`Unknown command: ${command}\nRun: essay help`);
  }
}

try {
  const code = main();
  process.exit(code ?? 0);
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
