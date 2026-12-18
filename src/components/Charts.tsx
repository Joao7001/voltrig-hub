interface CircularGaugeProps {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  label: string;
  sublabel?: string;
  color?: string;
}

export function CircularGauge({
  value,
  max = 100,
  size = 144,
  strokeWidth = 10,
  label,
  sublabel,
  color = '#B6F500',
}: CircularGaugeProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(1, Math.max(0, value / max));
  const offset = circumference * (1 - pct);

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#1B202B"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`font-mono-tech font-extrabold text-white ${size < 90 ? 'text-sm' : 'text-2xl'}`}>
          {label}
        </span>
        {sublabel && (
          <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}

interface AreaChartProps {
  series: Array<{ data: number[]; color: string; name: string }>;
  max?: number;
  height?: number;
  unit?: string;
}

export function RollingAreaChart({ series, max = 100, height = 130, unit = '%' }: AreaChartProps) {
  const w = 420;
  const h = height;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full overflow-visible" style={{ height }} preserveAspectRatio="none">
        {/* Horizontal grid lines */}
        {[0.25, 0.5, 0.75].map((frac) => (
          <line
            key={frac}
            x1={0}
            y1={h * frac}
            x2={w}
            y2={h * frac}
            stroke="#1C222E"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
        ))}

        {series.map((s, sIdx) => {
          const pts = s.data.length > 1 ? s.data : [0, 0];
          const coords = pts.map((v, i) => {
            const x = (i / Math.max(1, pts.length - 1)) * w;
            const y = h - (Math.min(max, Math.max(0, v)) / max) * (h - 14) - 7;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          });
          const linePath = `M ${coords.join(' L ')}`;
          const areaPath = `${linePath} L ${w},${h} L 0,${h} Z`;
          const lastCoord = coords[coords.length - 1]?.split(',') ?? ['0', '0'];

          return (
            <g key={sIdx}>
              <path d={areaPath} fill={s.color} fillOpacity="0.12" />
              <path d={linePath} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" />
              <circle cx={lastCoord[0]} cy={lastCoord[1]} r="3.5" fill={s.color} />
            </g>
          );
        })}
      </svg>
      <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono-tech text-zinc-500">
        <span>60s atrás</span>
        <div className="flex items-center gap-4">
          {series.map((s, i) => {
            const latest = s.data[s.data.length - 1] ?? 0;
            return (
              <span key={i} className="inline-flex items-center gap-1.5 text-zinc-300">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                {s.name}: <strong>{latest.toFixed(0)}{unit}</strong>
              </span>
            );
          })}
        </div>
        <span>Agora</span>
      </div>
    </div>
  );
}
