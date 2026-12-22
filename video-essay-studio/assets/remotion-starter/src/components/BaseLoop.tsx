import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';

type BaseLoopProps = {
  background?: string;
};

export const BaseLoop = ({background = '#080D14'}: BaseLoopProps) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const seconds = frame / fps;

  const glowX = 24 + Math.sin(seconds * 0.22) * 12;
  const glowY = 28 + Math.cos(seconds * 0.17) * 10;
  const glowX2 = 78 + Math.cos(seconds * 0.18) * 10;
  const gridShift = (seconds * 5) % 72;

  return (
    <AbsoluteFill style={{backgroundColor: background, overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(circle at ${glowX}% ${glowY}%, rgba(77,225,255,0.13), transparent 34%), radial-gradient(circle at ${glowX2}% 70%, rgba(255,212,59,0.09), transparent 28%), linear-gradient(135deg, rgba(255,255,255,0.025), transparent 45%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          transform: `translate(${-gridShift}px, ${-gridShift * 0.55}px)`,
          opacity: 0.72,
        }}
      />
      <AbsoluteFill
        style={{
          background: 'linear-gradient(180deg, rgba(0,0,0,0.02) 0%, rgba(0,0,0,0.20) 62%, rgba(0,0,0,0.50) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
