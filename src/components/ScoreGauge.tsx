interface ScoreGaugeProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}

export function ScoreGauge({
  score,
  size = 168,
  strokeWidth = 12,
  label,
  sublabel,
}: ScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 80
      ? '#32D583'
      : clamped >= 60
        ? '#19D7E7'
        : clamped >= 38
          ? '#F5B942'
          : '#F15B72';

  const statusText =
    label ??
    (clamped >= 80
      ? 'Strong'
      : clamped >= 60
        ? 'Moderate'
        : clamped >= 38
          ? 'At Risk'
          : 'Critical');

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Protection score ${clamped} out of 100, ${statusText}`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#1F314D"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1), stroke 250ms ease',
          }}
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-4xl font-semibold tracking-tight text-[#EEF4FC] tabular-nums">
          {clamped}
        </span>
        <span className="mt-0.5 text-xs font-medium text-[#8EA3C0]">{statusText}</span>
        {sublabel && <span className="mt-0.5 text-[11px] text-[#8EA3C0]/80">{sublabel}</span>}
      </div>
    </div>
  );
}
