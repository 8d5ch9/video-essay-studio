import {
  AbsoluteFill,
  Audio,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {BaseLoop} from './components/BaseLoop';
import {CueModule, resolveAsset} from './components/Modules';
import type {Cue, EpisodeProps, Theme} from './types';

const DEFAULT_THEME: Theme = {
  background: '#080D14',
  foreground: '#F4F1EA',
  accent: '#FFD43B',
  muted: '#93A4B8',
};

function cueStartFrame(cue: Cue, fps: number): number {
  if (typeof cue.visualStartFrame === 'number') return Math.max(0, cue.visualStartFrame);
  const keywordFrame = Math.round(cue.start * fps);
  return Math.max(0, keywordFrame - (Number(cue.leadFrames) || 0));
}

function cueDurationFrames(cue: Cue, fps: number, startFrame: number): number {
  if (typeof cue.durationInFrames === 'number' && cue.durationInFrames > 0) return cue.durationInFrames;
  return Math.max(1, Math.round(cue.end * fps) - startFrame);
}

function ActiveCaption({cues, captions}: {cues: Cue[]; captions: EpisodeProps['captions']}) {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const seconds = frame / fps;
  const cue = cues.find((item) => seconds >= item.start && seconds < item.end);
  if (!cue || !cue.caption_zh && !cue.caption_en) return null;
  const showZh = captions?.zh !== false && Boolean(cue.caption_zh);
  const showEn = captions?.en !== false && Boolean(cue.caption_en);
  const scale = width / 1920;
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: Math.max(26, 46 * (height / 1080)), pointerEvents: 'none'}}>
      <div
        style={{
          maxWidth: width * 0.82,
          padding: `${12 * scale}px ${24 * scale}px`,
          borderRadius: 14 * scale,
          backgroundColor: 'rgba(4, 8, 14, 0.72)',
          border: '1px solid rgba(255,255,255,0.10)',
          textAlign: 'center',
          fontFamily: '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif',
        }}
      >
        {showZh ? (
          <div style={{fontSize: 40 * scale, lineHeight: 1.32, fontWeight: 700, color: '#F7F4EC', textShadow: '0 2px 8px rgba(0,0,0,0.8)'}}>
            {cue.caption_zh}
          </div>
        ) : null}
        {showEn ? (
          <div style={{fontSize: 25 * scale, lineHeight: 1.35, fontWeight: 500, color: '#C7D2DF', marginTop: 4 * scale, textShadow: '0 2px 8px rgba(0,0,0,0.8)'}}>
            {cue.caption_en}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
}

export const Episode = (props: EpisodeProps) => {
  const {fps, width, height} = useVideoConfig();
  const theme: Theme = {...DEFAULT_THEME, ...(props.theme || {})};
  const cues = [...(props.cues || [])].sort((a, b) => a.start - b.start);
  const voiceSrc = resolveAsset(props.audio?.voice);
  const bgmSrc = resolveAsset(props.audio?.bgm);
  const presenterSrc = resolveAsset(props.presenter);

  return (
    <AbsoluteFill style={{backgroundColor: theme.background || '#080D14'}}>
      <BaseLoop background={theme.background || '#080D14'} />

      {cues.map((cue) => {
        const start = cueStartFrame(cue, fps);
        const duration = cueDurationFrames(cue, fps, start);
        return (
          <Sequence key={cue.id} from={start} durationInFrames={duration} name={`Cue ${cue.id} - ${cue.module}`}>
            <CueModule cue={cue} theme={theme} />
          </Sequence>
        );
      })}

      {cues.filter((cue) => cue.sfxAsset).map((cue) => {
        const src = resolveAsset(cue.sfxAsset);
        if (!src) return null;
        return (
          <Sequence key={`${cue.id}-sfx`} from={cueStartFrame(cue, fps)} durationInFrames={30} name={`SFX ${cue.id}`}>
            <Audio src={src} volume={0.45} />
          </Sequence>
        );
      })}

      {presenterSrc ? (
        <AbsoluteFill>
          <OffthreadVideo
            src={presenterSrc}
            muted
            style={{width: '100%', height: '100%', objectFit: 'contain'}}
          />
        </AbsoluteFill>
      ) : null}

      {voiceSrc ? <Audio src={voiceSrc} volume={props.audio?.voiceVolume ?? 1} /> : null}
      {bgmSrc ? <Audio src={bgmSrc} volume={props.audio?.bgmVolume ?? 0.12} /> : null}

      <ActiveCaption cues={cues} captions={props.captions} />
    </AbsoluteFill>
  );
};
