import React from 'react';

interface WaveformVisualizerProps {
  peaks: number[];
  progress?: number; // 0 to 1
  isPlaying?: boolean;
  onSeek?: (ratio: number) => void;
  accent?: 'blue' | 'amber' | 'crimson' | 'emerald';
  height?: number;
}

export const WaveformVisualizer: React.FC<WaveformVisualizerProps> = ({
  peaks,
  progress = 0,
  isPlaying = false,
  onSeek,
  accent = 'blue',
  height = 88,
}) => {
  const safePeaks =
    peaks.length > 0
      ? peaks
      : Array.from({ length: 72 }, (_, i) => 0.18 + 0.35 * Math.abs(Math.sin(i * 0.25)));

  const activeGradient =
    accent === 'crimson'
      ? 'from-red-500 to-violet-500'
      : accent === 'amber'
      ? 'from-amber-400 to-blue-500'
      : accent === 'emerald'
      ? 'from-emerald-400 to-blue-500'
      : 'from-blue-400 to-violet-500';

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onSeek) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(ratio);
  };

  return (
    <div
      role={onSeek ? 'slider' : 'img'}
      aria-label="Audio waveform visualization"
      aria-valuenow={onSeek ? Math.round(progress * 100) : undefined}
      aria-valuemin={onSeek ? 0 : undefined}
      aria-valuemax={onSeek ? 100 : undefined}
      tabIndex={onSeek ? 0 : undefined}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (!onSeek) return;
        if (e.key === 'ArrowRight') onSeek(Math.min(1, progress + 0.05));
        if (e.key === 'ArrowLeft') onSeek(Math.max(0, progress - 0.05));
      }}
      style={{ height: `${height}px` }}
      className={`relative w-full flex items-center gap-[2px] px-2 rounded-lg bg-[#050814]/80 border border-slate-800/80 select-none overflow-hidden ${
        onSeek ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500' : ''
      }`}
    >
      {safePeaks.map((peak, index) => {
        const barRatio = index / safePeaks.length;
        const isPlayed = barRatio <= progress;
        const barHeight = Math.max(10, Math.round(peak * 86));
        return (
          <div
            key={index}
            className="flex-1 h-full flex items-center justify-center"
          >
            <div
              style={{
                height: `${barHeight}%`,
                transform: isPlaying && isPlayed ? 'scaleY(1.06)' : 'scaleY(1)',
              }}
              className={`w-full max-w-[4px] rounded-xs transition-transform duration-150 ${
                isPlayed
                  ? `bg-gradient-to-t ${activeGradient} opacity-100`
                  : 'bg-slate-700/65 hover:bg-slate-600/80'
              }`}
            />
          </div>
        );
      })}

      {progress > 0 && progress < 1 && (
        <div
          style={{ left: `${progress * 100}%` }}
          className="pointer-events-none absolute top-0 bottom-0 w-px bg-blue-300/80"
        />
      )}
    </div>
  );
};
