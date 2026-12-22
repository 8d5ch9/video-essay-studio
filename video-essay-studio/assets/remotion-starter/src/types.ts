export type Theme = {
  background?: string;
  foreground?: string;
  accent?: string;
  muted?: string;
};

export type Cue = {
  id: string;
  section?: string;
  start: number;
  end: number;
  keywordFrame?: number;
  visualStartFrame?: number;
  endFrame?: number;
  durationInFrames?: number;
  spoken?: string;
  trigger?: string;
  module: string;
  asset?: string | null;
  props?: Record<string, any>;
  caption_zh?: string;
  caption_en?: string;
  enter?: string;
  enterFrames?: number;
  leadFrames?: number;
  emphasis?: string;
  exit?: string;
  sfx?: string;
  sfxAsset?: string | null;
  source?: string;
  allowOverlap?: boolean;
  [key: string]: unknown;
};

export type EpisodeProps = {
  schemaVersion?: number;
  title: string;
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  presenter?: string | null;
  audio?: {
    voice?: string | null;
    bgm?: string | null;
    voiceVolume?: number;
    bgmVolume?: number;
  };
  captions?: {zh?: boolean; en?: boolean};
  theme?: Theme;
  cues: Cue[];
};
