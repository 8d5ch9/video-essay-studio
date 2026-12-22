import {Composition} from 'remotion';
import {Episode} from './Episode';
import type {EpisodeProps} from './types';

const defaultProps: EpisodeProps = {
  title: 'Untitled Episode',
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: 7200,
  presenter: null,
  audio: {voice: null, bgm: null, voiceVolume: 1, bgmVolume: 0.12},
  captions: {zh: true, en: true},
  theme: {background: '#080D14', foreground: '#F4F1EA', accent: '#FFD43B', muted: '#93A4B8'},
  cues: [],
};

export const RemotionRoot = () => {
  return (
    <Composition
      id="Episode"
      component={Episode}
      width={1920}
      height={1080}
      fps={30}
      durationInFrames={7200}
      defaultProps={defaultProps}
      calculateMetadata={({props}) => ({
        durationInFrames: Math.max(1, Number(props.durationInFrames) || 7200),
        fps: Math.max(1, Number(props.fps) || 30),
        width: Math.max(1, Number(props.width) || 1920),
        height: Math.max(1, Number(props.height) || 1080),
      })}
    />
  );
};
