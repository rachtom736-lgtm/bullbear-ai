import React, { useMemo, useState } from 'react';
import type { FinancialPeriod, PricePoint } from '../types/finance.ts';
import { formatCurrencyCompact, formatPrice } from '../utils/formatters.ts';

interface StockPriceChartProps {
  data: PricePoint[];
  currency: string;
  isPositive: boolean;
}

export const StockPriceChart: React.FC<StockPriceChartProps> = ({
  data,
  currency,
  isPositive,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const chartGeometry = useMemo(() => {
    if (data.length < 2) return null;
    const width = 760;
    const height = 280;
    const padLeft = 12;
    const padRight = 64;
    const padTop = 16;
    const padBottom = 46;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const closes = data.map((d) => d.close);
    const minP = Math.min(...closes);
    const maxP = Math.max(...closes);
    const rangeP = maxP - minP || 1;
    const yMin = minP - rangeP * 0.08;
    const yMax = maxP + rangeP * 0.08;

    const volumes = data.map((d) => d.volume);
    const maxVol = Math.max(...volumes, 1);

    const points = data.map((d, i) => {
      const x = padLeft + (i / (data.length - 1)) * plotW;
      const y = padTop + ((yMax - d.close) / (yMax - yMin)) * plotH;
      const volH = (d.volume / maxVol) * 34;
      return { x, y, volH, datum: d };
    });

    const linePath = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');

    const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
      padTop + plotH
    ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const price = yMax - t * (yMax - yMin);
      const y = padTop + t * plotH;
      return { price, y };
    });

    const xLabelIndices = [
      0,
      Math.floor(data.length * 0.25),
      Math.floor(data.length * 0.5),
      Math.floor(data.length * 0.75),
      data.length - 1,
    ];

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      plotW,
      plotH,
      points,
      linePath,
      areaPath,
      yTicks,
      xLabelIndices,
    };
  }, [data]);

  if (!chartGeometry || data.length < 2) {
    return (
      <div className="flex h-[280px] items-center justify-center border border-slate-800/80 bg-[#0B1018] rounded-lg text-sm text-slate-400">
        Historical price series unavailable for this ticker.
      </div>
    );
  }

  const activePoint =
    hoverIdx !== null && chartGeometry.points[hoverIdx]
      ? chartGeometry.points[hoverIdx]
      : chartGeometry.points[chartGeometry.points.length - 1];

  const strokeColor = isPositive ? '#10B981' : '#EF4444';
  const fillId = isPositive ? 'bullAreaGrad' : 'bearAreaGrad';

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * chartGeometry.width;
    const clamped = Math.max(
      chartGeometry.padLeft,
      Math.min(chartGeometry.padLeft + chartGeometry.plotW, relX)
    );
    const ratio = (clamped - chartGeometry.padLeft) / chartGeometry.plotW;
    const idx = Math.round(ratio * (data.length - 1));
    setHoverIdx(Math.max(0, Math.min(data.length - 1, idx)));
  };

  return (
    <div className="space-y-3">
      {/* Live Crosshair Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums text-slate-400">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="text-slate-200 font-medium">{activePoint.datum.date}</span>
          <span>O {formatPrice(activePoint.datum.open, currency)}</span>
          <span>H {formatPrice(activePoint.datum.high, currency)}</span>
          <span>L {formatPrice(activePoint.datum.low, currency)}</span>
          <span className="text-slate-100 font-semibold">
            C {formatPrice(activePoint.datum.close, currency)}
          </span>
        </div>
        <span>Vol {(activePoint.datum.volume / 1e6).toFixed(2)}M</span>
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
          className="w-full h-auto overflow-visible select-none cursor-crosshair"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
          role="img"
          aria-label="Historical stock price chart"
        >
          <defs>
            <linearGradient id="bullAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="bearAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#EF4444" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#EF4444" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Right Price Axis */}
          {chartGeometry.yTicks.map((tick, idx) => (
            <g key={idx}>
              <line
                x1={chartGeometry.padLeft}
                x2={chartGeometry.padLeft + chartGeometry.plotW}
                y1={tick.y}
                y2={tick.y}
                stroke="rgba(148, 163, 184, 0.1)"
                strokeDasharray="3 3"
              />
              <text
                x={chartGeometry.padLeft + chartGeometry.plotW + 8}
                y={tick.y + 4}
                fill="#94A3B8"
                fontSize="10.5"
                fontFamily="JetBrains Mono, monospace"
              >
                ${tick.price.toFixed(tick.price >= 100 ? 0 : 2)}
              </text>
            </g>
          ))}

          {/* Volume Histogram */}
          {chartGeometry.points.map((pt, i) => (
            <rect
              key={i}
              x={pt.x - 1}
              y={chartGeometry.padTop + chartGeometry.plotH - pt.volH}
              width={Math.max(1.5, chartGeometry.plotW / data.length - 1)}
              height={pt.volH}
              fill="rgba(148, 163, 184, 0.14)"
            />
          ))}

          {/* Area Fill & Price Line */}
          <path d={chartGeometry.areaPath} fill={`url(#${fillId})`} />
          <path
            d={chartGeometry.linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* X-Axis Dates */}
          {chartGeometry.xLabelIndices.map((idx) => {
            const pt = chartGeometry.points[idx];
            if (!pt) return null;
            return (
              <text
                key={idx}
                x={pt.x}
                y={chartGeometry.height - 10}
                textAnchor={
                  idx === 0 ? 'start' : idx === data.length - 1 ? 'end' : 'middle'
                }
                fill="#64748B"
                fontSize="10.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {pt.datum.date.slice(2)}
              </text>
            );
          })}

          {/* Active Crosshair */}
          <line
            x1={activePoint.x}
            x2={activePoint.x}
            y1={chartGeometry.padTop}
            y2={chartGeometry.padTop + chartGeometry.plotH}
            stroke="rgba(226, 232, 240, 0.35)"
            strokeDasharray="3 3"
          />
          <circle
            cx={activePoint.x}
            cy={activePoint.y}
            r="4"
            fill={strokeColor}
            stroke="#090D14"
            strokeWidth="2"
          />
        </svg>
      </div>
    </div>
  );
};

interface FundamentalsTrendChartProps {
  annual: FinancialPeriod[];
  quarterly: FinancialPeriod[];
}

export const FundamentalsTrendChart: React.FC<FundamentalsTrendChartProps> = ({
  annual,
  quarterly,
}) => {
  const [cadence, setCadence] = useState<'annual' | 'quarterly'>('annual');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const periods = cadence === 'annual' ? annual : quarterly;
  const maxVal = useMemo(() => {
    const nums = periods.flatMap((p) => [p.revenue || 0, Math.abs(p.netIncome || 0)]);
    return Math.max(...nums, 1);
  }, [periods]);

  const activePeriod =
    hoverIdx !== null && periods[hoverIdx]
      ? periods[hoverIdx]
      : periods[periods.length - 1] || null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-xs bg-sky-500/80" />
            Revenue
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-xs bg-emerald-500/85" />
            Net Income
          </span>
        </div>

        <div className="inline-flex items-center p-0.5 rounded-md bg-[#090D14] border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setCadence('annual');
              setHoverIdx(null);
            }}
            className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
              cadence === 'annual'
                ? 'bg-slate-800 text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Annual (10-K)
          </button>
          <button
            type="button"
            onClick={() => {
              setCadence('quarterly');
              setHoverIdx(null);
            }}
            className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
              cadence === 'quarterly'
                ? 'bg-slate-800 text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Quarterly (10-Q)
          </button>
        </div>
      </div>

      {periods.length === 0 ? (
        <div className="flex h-[220px] items-center justify-center border border-slate-800/80 bg-[#0B1018] rounded-lg text-sm text-slate-400">
          SEC XBRL revenue & earnings history unavailable.
        </div>
      ) : (
        <>
          {activePeriod && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-slate-300 bg-[#0B1018] px-3 py-2 rounded-md border border-slate-800/70">
              <span className="text-slate-100 font-semibold">
                {activePeriod.periodLabel} ({activePeriod.endDate})
              </span>
              <div className="flex items-center gap-4">
                <span className="text-sky-400">
                  Rev {formatCurrencyCompact(activePeriod.revenue)}
                </span>
                <span
                  className={
                    (activePeriod.netIncome ?? 0) >= 0
                      ? 'text-emerald-400'
                      : 'text-red-400'
                  }
                >
                  Net {formatCurrencyCompact(activePeriod.netIncome)}
                </span>
              </div>
            </div>
          )}

          <div className="h-[196px] flex items-end gap-2 pt-3 pb-1 border-b border-slate-800/80">
            {periods.map((p, idx) => {
              const revPct = Math.max(
                4,
                Math.round(((p.revenue || 0) / maxVal) * 100)
              );
              const niVal = p.netIncome || 0;
              const niPct = Math.max(
                3,
                Math.round((Math.abs(niVal) / maxVal) * 100)
              );
              const isSelected =
                hoverIdx === idx || (hoverIdx === null && idx === periods.length - 1);

              return (
                <button
                  key={`${p.periodLabel}-${p.endDate}`}
                  type="button"
                  onMouseEnter={() => setHoverIdx(idx)}
                  onFocus={() => setHoverIdx(idx)}
                  className={`group flex-1 h-full flex flex-col justify-end items-center gap-1.5 rounded-t-sm transition-opacity focus:outline-none ${
                    isSelected ? 'opacity-100' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="w-full flex items-end justify-center gap-1 h-[156px]">
                    <div
                      style={{ height: `${p.revenue !== null ? revPct : 0}%` }}
                      className="w-2.5 sm:w-3.5 bg-sky-500/80 rounded-t-xs transition-all duration-150"
                      title={`Revenue: ${formatCurrencyCompact(p.revenue)}`}
                    />
                    <div
                      style={{ height: `${p.netIncome !== null ? niPct : 0}%` }}
                      className={`w-2.5 sm:w-3.5 rounded-t-xs transition-all duration-150 ${
                        niVal >= 0 ? 'bg-emerald-500/85' : 'bg-red-500/85'
                      }`}
                      title={`Net Income: ${formatCurrencyCompact(p.netIncome)}`}
                    />
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400 truncate max-w-full">
                    {p.periodLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
