import type {CSSProperties, ReactNode} from 'react';
import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {Cue, Theme} from '../types';

const FONT_FAMILY = '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", "Noto Sans SC", sans-serif';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export function resolveAsset(asset?: string | null): string | null {
  if (!asset) return null;
  if (/^https?:\/\//i.test(asset)) return asset;
  return staticFile(asset.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^public\//, ''));
}

function isVideoAsset(asset?: string | null): boolean {
  return Boolean(asset && /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(asset));
}

function AssetView({asset, style, fit = 'contain'}: {asset?: string | null; style?: CSSProperties; fit?: CSSProperties['objectFit']}) {
  const src = resolveAsset(asset);
  if (!src) return null;
  if (isVideoAsset(asset)) {
    return <OffthreadVideo src={src} muted style={{width: '100%', height: '100%', objectFit: fit, ...style}} />;
  }
  return <Img src={src} style={{width: '100%', height: '100%', objectFit: fit, ...style}} />;
}

function Stage({children, padding = '90px 120px 130px'}: {children: ReactNode; padding?: string}) {
  return (
    <AbsoluteFill style={{color: '#F4F1EA', fontFamily: FONT_FAMILY, padding, boxSizing: 'border-box'}}>
      {children}
    </AbsoluteFill>
  );
}

function ModuleTitle({label, title, accent}: {label?: string; title?: string; accent: string}) {
  if (!title) return null;
  return (
    <div style={{marginBottom: 38}}>
      {label ? <div style={{fontSize: 28, letterSpacing: 5, color: accent, fontWeight: 800, marginBottom: 10}}>{label}</div> : null}
      <div style={{fontSize: 58, fontWeight: 850, letterSpacing: -1, lineHeight: 1.15}}>{title}</div>
    </div>
  );
}

function KeywordBackplate({cue, theme}: {cue: Cue; theme: Theme}) {
  const frame = useCurrentFrame();
  const accent = String(cue.props?.accent || theme.accent || '#FFD43B');
  const text = String(cue.props?.text || cue.trigger || cue.spoken || '核心关键词');
  const kicker = String(cue.props?.kicker || cue.section || 'KEY IDEA');
  const lineProgress = interpolate(frame, [6, 18], [0, 1], clamp);
  return (
    <Stage padding="112px 140px 150px">
      <div style={{maxWidth: 1380}}>
        <div style={{fontSize: 30, letterSpacing: 7, color: accent, fontWeight: 850, marginBottom: 18}}>{kicker}</div>
        <div style={{fontSize: text.length > 10 ? 112 : 150, fontWeight: 900, lineHeight: 1.06, letterSpacing: -4, textShadow: '0 10px 35px rgba(0,0,0,0.38)'}}>
          {text}
        </div>
        <div
          style={{
            width: Math.min(860, 170 + text.length * 70),
            height: 12,
            backgroundColor: accent,
            marginTop: 28,
            transformOrigin: 'left center',
            transform: `scaleX(${lineProgress})`,
            borderRadius: 8,
          }}
        />
        {cue.props?.subtitle ? (
          <div style={{fontSize: 38, color: theme.muted || '#93A4B8', marginTop: 24, lineHeight: 1.35}}>{String(cue.props.subtitle)}</div>
        ) : null}
      </div>
    </Stage>
  );
}

function ScreenshotWindow({cue, theme}: {cue: Cue; theme: Theme}) {
  const accent = String(cue.props?.accent || theme.accent || '#FFD43B');
  const title = String(cue.props?.title || cue.trigger || '');
  return (
    <Stage padding="78px 110px 135px">
      <ModuleTitle label={String(cue.props?.kicker || 'EVIDENCE')} title={title} accent={accent} />
      <div
        style={{
          height: title ? 715 : 780,
          borderRadius: 26,
          border: '2px solid rgba(255,255,255,0.18)',
          backgroundColor: 'rgba(12,19,29,0.92)',
          boxShadow: '0 32px 90px rgba(0,0,0,0.45)',
          overflow: 'hidden',
        }}
      >
        <div style={{height: 52, display: 'flex', alignItems: 'center', gap: 12, padding: '0 24px', backgroundColor: 'rgba(255,255,255,0.055)'}}>
          {['#FF6259', '#FFBD2E', '#28C840'].map((color) => <div key={color} style={{width: 15, height: 15, borderRadius: 99, backgroundColor: color}} />)}
          <div style={{marginLeft: 16, fontSize: 22, color: theme.muted || '#93A4B8'}}>{String(cue.props?.windowTitle || 'SOURCE / SCREENSHOT')}</div>
        </div>
        <div style={{height: 'calc(100% - 52px)', padding: 20, boxSizing: 'border-box'}}>
          <div style={{width: '100%', height: '100%', borderRadius: 14, overflow: 'hidden', backgroundColor: '#0C121C', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            {cue.asset ? <AssetView asset={cue.asset} fit="contain" /> : <div style={{fontSize: 46, color: theme.muted || '#93A4B8'}}>{String(cue.props?.placeholder || 'Place screenshot here')}</div>}
          </div>
        </div>
      </div>
      {cue.source ? <div style={{fontSize: 22, color: theme.muted || '#93A4B8', marginTop: 14, textAlign: 'right'}}>来源：{cue.source}</div> : null}
    </Stage>
  );
}

function RankingCard({cue, theme}: {cue: Cue; theme: Theme}) {
  const frame = useCurrentFrame();
  const accent = String(cue.props?.accent || theme.accent || '#FFD43B');
  const items = (Array.isArray(cue.props?.items) ? cue.props.items : Array.isArray(cue.props?.rows) ? cue.props.rows : []).slice(0, 8) as Array<any>;
  const highlight = Number(cue.props?.highlightIndex ?? 0);
  return (
    <Stage padding="88px 110px 135px">
      <ModuleTitle label={String(cue.props?.kicker || 'RANKING')} title={String(cue.props?.title || '')} accent={accent} />
      <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
        {items.map((item, index) => {
          const progress = interpolate(frame, [index * 3, index * 3 + 8], [0, 1], clamp);
          const active = index === highlight;
          const label = String(item.label ?? item.name ?? item.title ?? '');
          const value = String(item.value ?? item.score ?? item.metric ?? '');
          return (
            <div
              key={`${label}-${index}`}
              style={{
                display: 'grid', gridTemplateColumns: '90px 1fr auto', alignItems: 'center', gap: 26,
                minHeight: 78, padding: '0 28px', borderRadius: 16,
                backgroundColor: active ? 'rgba(255,212,59,0.14)' : 'rgba(13,22,34,0.86)',
                border: active ? `2px solid ${accent}` : '1px solid rgba(255,255,255,0.08)',
                opacity: progress, transform: `translateX(${(1 - progress) * 42}px)`,
              }}
            >
              <div style={{fontSize: 34, fontWeight: 900, color: active ? accent : (theme.muted || '#93A4B8')}}>{String(index + 1).padStart(2, '0')}</div>
              <div style={{fontSize: 38, fontWeight: 760}}>{label}</div>
              <div style={{fontSize: 38, fontWeight: 850, color: active ? accent : (theme.foreground || '#F4F1EA')}}>{value}</div>
            </div>
          );
        })}
        {!items.length ? <div style={{fontSize: 46, color: theme.muted || '#93A4B8'}}>{String(cue.props?.text || cue.trigger || 'Add props.items / props.rows')}</div> : null}
      </div>
      {cue.source ? <div style={{fontSize: 22, color: theme.muted || '#93A4B8', marginTop: 16}}>来源：{cue.source}</div> : null}
    </Stage>
  );
}

function ChartCard({cue, theme}: {cue: Cue; theme: Theme}) {
  const frame = useCurrentFrame();
  const accent = String(cue.props?.accent || theme.accent || '#4DE1FF');
  const bars = (Array.isArray(cue.props?.bars) ? cue.props.bars : []).slice(0, 6) as Array<{label: string; value: number}>;
  const values = Array.isArray(cue.props?.values) ? (cue.props.values as number[]).map((v, i) => ({label: `Item ${i + 1}`, value: Number(v)})) : [];
  const data = bars.length ? bars : values;
  const maxValue = Math.max(1, ...data.map((d) => Math.abs(Number(d.value) || 0)));
  const highlight = Number(cue.props?.highlightIndex ?? -1);
  return (
    <Stage padding="88px 120px 140px">
      <ModuleTitle label={String(cue.props?.kicker || 'DATA')} title={String(cue.props?.title || '')} accent={accent} />
      <div style={{height: 590, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 64, borderBottom: '2px solid rgba(255,255,255,0.16)', padding: '0 60px 24px'}}>
        {data.map((item, index) => {
          const value = Math.max(0, Number(item.value) || 0);
          const progress = interpolate(frame, [index * 4, index * 4 + 14], [0, 1], clamp);
          const barHeight = Math.max(18, (value / maxValue) * 430 * progress);
          const active = index === highlight;
          return (
            <div key={`${item.label}-${index}`} style={{flex: 1, maxWidth: 230, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center'}}>
              <div style={{fontSize: active ? 60 : 46, fontWeight: 900, color: active ? accent : (theme.foreground || '#F4F1EA'), marginBottom: 16}}>{value}</div>
              <div style={{width: '76%', height: barHeight, borderRadius: '18px 18px 4px 4px', backgroundColor: active ? accent : 'rgba(147,164,184,0.55)', boxShadow: active ? `0 0 44px ${accent}55` : 'none'}} />
              <div style={{fontSize: 30, color: theme.muted || '#93A4B8', marginTop: 18, textAlign: 'center'}}>{String(item.label)}</div>
            </div>
          );
        })}
        {!data.length ? <div style={{fontSize: 46, color: theme.muted || '#93A4B8'}}>{String(cue.props?.text || cue.trigger || 'Add props.bars or props.values')}</div> : null}
      </div>
      {cue.source ? <div style={{fontSize: 22, color: theme.muted || '#93A4B8', marginTop: 16}}>来源：{cue.source}</div> : null}
    </Stage>
  );
}

function FlowDiagram({cue, theme}: {cue: Cue; theme: Theme}) {
  const frame = useCurrentFrame();
  const accent = String(cue.props?.accent || theme.accent || '#A78BFA');
  const steps = (Array.isArray(cue.props?.steps) ? cue.props.steps : []).slice(0, 5) as Array<any>;
  return (
    <Stage padding="96px 120px 140px">
      <ModuleTitle label={String(cue.props?.kicker || 'FRAMEWORK')} title={String(cue.props?.title || '')} accent={accent} />
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26, marginTop: 80}}>
        {steps.map((step, index) => {
          const label = typeof step === 'string' ? step : String(step.title ?? step.label ?? step.text ?? '');
          const detail = typeof step === 'string' ? '' : String(step.detail ?? step.subtitle ?? '');
          const progress = interpolate(frame, [index * 6, index * 6 + 10], [0, 1], clamp);
          return (
            <div key={`${label}-${index}`} style={{display: 'flex', alignItems: 'center', gap: 26}}>
              <div style={{width: 400, minHeight: 250, padding: '32px 28px', borderRadius: 24, backgroundColor: 'rgba(13,22,34,0.90)', border: `2px solid ${index === 0 ? accent : 'rgba(255,255,255,0.13)'}`, boxShadow: '0 22px 60px rgba(0,0,0,0.34)', opacity: progress, transform: `translateY(${(1 - progress) * 30}px)`}}>
                <div style={{fontSize: 30, fontWeight: 900, color: accent, marginBottom: 28}}>{String(index + 1).padStart(2, '0')}</div>
                <div style={{fontSize: 42, fontWeight: 850, lineHeight: 1.25}}>{label}</div>
                {detail ? <div style={{fontSize: 26, color: theme.muted || '#93A4B8', marginTop: 16, lineHeight: 1.35}}>{detail}</div> : null}
              </div>
              {index < steps.length - 1 ? <div style={{fontSize: 54, color: accent, opacity: progress}}>→</div> : null}
            </div>
          );
        })}
        {!steps.length ? <div style={{fontSize: 46, color: theme.muted || '#93A4B8'}}>{String(cue.props?.text || 'Add props.steps array')}</div> : null}
      </div>
    </Stage>
  );
}

function QuoteCard({cue, theme}: {cue: Cue; theme: Theme}) {
  const frame = useCurrentFrame();
  const accent = String(cue.props?.accent || theme.accent || '#FFD43B');
  const text = String(cue.props?.text || cue.spoken || '');
  const label = String(cue.props?.label || 'TAKEAWAY');
  const progress = interpolate(frame, [8, 22], [0, 1], clamp);
  return (
    <Stage padding="120px 150px 160px">
      <div style={{height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center'}}>
        <div style={{fontSize: 30, letterSpacing: 8, color: accent, fontWeight: 850, marginBottom: 36}}>{label}</div>
        <div style={{fontSize: text.length > 16 ? 92 : 124, fontWeight: 900, lineHeight: 1.2, letterSpacing: -3, maxWidth: 1550}}>{text}</div>
        <div style={{height: 12, width: 240 + text.length * 28, maxWidth: 940, backgroundColor: accent, marginTop: 38, borderRadius: 8, transformOrigin: 'center', transform: `scaleX(${progress})`}} />
      </div>
    </Stage>
  );
}

function BrowserWindow({cue, theme}: {cue: Cue; theme: Theme}) {
  const accent = String(cue.props?.accent || theme.accent || '#4DE1FF');
  return (
    <Stage padding="76px 96px 130px">
      <div style={{height: '100%', borderRadius: 24, overflow: 'hidden', border: '2px solid rgba(255,255,255,0.17)', backgroundColor: 'rgba(9,15,24,0.94)', boxShadow: '0 34px 100px rgba(0,0,0,0.5)'}}>
        <div style={{height: 64, display: 'flex', alignItems: 'center', padding: '0 24px', gap: 14, backgroundColor: 'rgba(255,255,255,0.06)'}}>
          {['#FF6259', '#FFBD2E', '#28C840'].map((color) => <div key={color} style={{width: 16, height: 16, borderRadius: 99, backgroundColor: color}} />)}
          <div style={{flex: 1, marginLeft: 14, height: 34, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.28)', display: 'flex', alignItems: 'center', padding: '0 18px', fontSize: 21, color: theme.muted || '#93A4B8'}}>{String(cue.props?.url || 'demo://tool-workspace')}</div>
        </div>
        <div style={{position: 'relative', height: 'calc(100% - 64px)', backgroundColor: '#0A111B', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          {cue.asset ? <AssetView asset={cue.asset} fit="contain" /> : <div style={{fontSize: 46, color: accent}}>{String(cue.props?.text || 'Add a UI screenshot or screen recording asset')}</div>}
          {cue.props?.step ? <div style={{position: 'absolute', top: 24, left: 24, padding: '10px 20px', borderRadius: 999, backgroundColor: accent, color: '#081018', fontSize: 28, fontWeight: 900}}>{String(cue.props.step)}</div> : null}
        </div>
      </div>
    </Stage>
  );
}

function ChapterCard({cue, theme}: {cue: Cue; theme: Theme}) {
  const frame = useCurrentFrame();
  const accent = String(cue.props?.accent || theme.accent || '#FFD43B');
  const progress = interpolate(frame, [5, 20], [0, 1], clamp);
  return (
    <Stage padding="110px 140px 150px">
      <div style={{height: '100%', display: 'grid', gridTemplateColumns: '310px 1fr', gap: 68, alignItems: 'center'}}>
        <div style={{fontSize: 230, lineHeight: 1, fontWeight: 950, color: accent, opacity: 0.92}}>{String(cue.props?.number || '01')}</div>
        <div>
          <div style={{fontSize: 30, letterSpacing: 8, color: accent, fontWeight: 850, marginBottom: 20}}>{String(cue.props?.kicker || cue.section || 'CHAPTER')}</div>
          <div style={{fontSize: 120, lineHeight: 1.05, fontWeight: 950, letterSpacing: -4}}>{String(cue.props?.title || cue.trigger || '')}</div>
          {cue.props?.subtitle ? <div style={{fontSize: 42, color: theme.muted || '#93A4B8', marginTop: 26}}>{String(cue.props.subtitle)}</div> : null}
          <div style={{height: 10, width: 680, backgroundColor: accent, marginTop: 36, transformOrigin: 'left', transform: `scaleX(${progress})`, borderRadius: 6}} />
        </div>
      </div>
    </Stage>
  );
}

function BrollCard({cue, theme}: {cue: Cue; theme: Theme}) {
  return (
    <AbsoluteFill style={{fontFamily: FONT_FAMILY}}>
      {cue.asset ? <AssetView asset={cue.asset} fit="cover" /> : <AbsoluteFill style={{background: 'linear-gradient(135deg,#122334,#3A191C)'}} />}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.05), rgba(0,0,0,0.42) 55%, rgba(0,0,0,0.86) 100%)'}} />
      <div style={{position: 'absolute', left: 120, right: 120, bottom: 170, color: '#F4F1EA'}}>
        {cue.props?.label ? <div style={{fontSize: 28, letterSpacing: 6, color: String(cue.props?.accent || theme.accent || '#FFD43B'), fontWeight: 850, marginBottom: 16}}>{String(cue.props.label)}</div> : null}
        <div style={{fontSize: 76, lineHeight: 1.12, fontWeight: 900, maxWidth: 1450}}>{String(cue.props?.text || cue.trigger || cue.spoken || '')}</div>
      </div>
    </AbsoluteFill>
  );
}

function CustomImageCard({cue}: {cue: Cue}) {
  if (!cue.asset) return <Stage><div style={{fontSize: 46}}>Missing asset</div></Stage>;
  return <AbsoluteFill><AssetView asset={cue.asset} fit="contain" /></AbsoluteFill>;
}

function ModuleBody({cue, theme}: {cue: Cue; theme: Theme}) {
  switch (cue.module) {
    case 'keyword_backplate': return <KeywordBackplate cue={cue} theme={theme} />;
    case 'screenshot_window': return <ScreenshotWindow cue={cue} theme={theme} />;
    case 'ranking_card': return <RankingCard cue={cue} theme={theme} />;
    case 'chart_card': return <ChartCard cue={cue} theme={theme} />;
    case 'flow_diagram': return <FlowDiagram cue={cue} theme={theme} />;
    case 'quote_card': return <QuoteCard cue={cue} theme={theme} />;
    case 'browser_window': return <BrowserWindow cue={cue} theme={theme} />;
    case 'chapter_card': return <ChapterCard cue={cue} theme={theme} />;
    case 'broll': return <BrollCard cue={cue} theme={theme} />;
    case 'custom_image': return <CustomImageCard cue={cue} />;
    case 'base_loop': return null;
    default: return <KeywordBackplate cue={cue} theme={theme} />;
  }
}

export function CueModule({cue, theme}: {cue: Cue; theme: Theme}) {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const enterFrames = Math.max(1, Number(cue.enterFrames) || 8);
  const progress = interpolate(frame, [0, enterFrames], [0, 1], clamp);
  let transform = `scale(${0.985 + progress * 0.015})`;
  if (cue.enter === 'slide_up') transform = `translateY(${(1 - progress) * 44}px) scale(${0.99 + progress * 0.01})`;
  if (cue.enter === 'slide_left') transform = `translateX(${(1 - progress) * -54}px) scale(${0.99 + progress * 0.01})`;
  if (cue.enter === 'wipe_left') transform = `translateY(0) scale(${0.99 + progress * 0.01})`;
  return (
    <AbsoluteFill style={{opacity: progress, transform, transformOrigin: 'center center'}}>
      <AbsoluteFill style={{transform: `scale(${width / 1920}, ${height / 1080})`, transformOrigin: 'top left', width: 1920, height: 1080, position: 'absolute', left: 0, top: 0}}>
        <ModuleBody cue={cue} theme={theme} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
