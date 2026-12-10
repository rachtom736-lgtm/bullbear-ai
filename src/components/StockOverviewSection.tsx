import React from 'react';
import { Play, TrendingDown, TrendingUp } from 'lucide-react';
import type { StockOverviewData } from '../types/finance.ts';
import {
  formatCurrencyCompact,
  formatDateTime,
  formatPercent,
  formatPrice,
  formatRatio,
} from '../utils/formatters.ts';
import { FundamentalsTrendChart, StockPriceChart } from './Charts.tsx';

interface StockOverviewSectionProps {
  stock: StockOverviewData | null;
  loading: boolean;
  error: string | null;
  range: string;
  onRangeChange: (newRange: string) => void;
  onStartDebate: () => void;
  debateRunning: boolean;
  hasDebateResult: boolean;
}

const RANGES = [
  { id: '1mo', label: '1M' },
  { id: '3mo', label: '3M' },
  { id: '6mo', label: '6M' },
  { id: '1y', label: '1Y' },
  { id: '5y', label: '5Y' },
];

export const StockOverviewSection: React.FC<StockOverviewSectionProps> = ({
  stock,
  loading,
  error,
  range,
  onRangeChange,
  onStartDebate,
  debateRunning,
  hasDebateResult,
}) => {
  if (error) {
    return (
      <section className="rounded-lg border border-red-500/30 bg-[#111824] p-6">
        <h2 className="text-lg font-semibold text-red-400">
          Market & Filing Data Unavailable
        </h2>
        <p className="mt-2 text-sm text-slate-300">{error}</p>
      </section>
    );
  }

  if (loading && !stock) {
    return (
      <section className="space-y-6 animate-pulse">
        <div className="h-24 rounded-lg border border-slate-800/80 bg-[#111824]" />
        <div className="h-32 rounded-lg border border-slate-800/80 bg-[#111824]" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-80 rounded-lg border border-slate-800/80 bg-[#111824]" />
          <div className="lg:col-span-5 h-80 rounded-lg border border-slate-800/80 bg-[#111824]" />
        </div>
      </section>
    );
  }

  if (!stock) return null;

  const isPositive = (stock.priceChange ?? 0) >= 0;
  const m = stock.metrics;

  const metricCells = [
    { label: 'Market Cap', value: formatCurrencyCompact(m.marketCap) },
    { label: 'P/E Ratio (TTM)', value: formatRatio(m.peRatio) },
    { label: 'Revenue (TTM)', value: formatCurrencyCompact(m.revenueTTM) },
    { label: 'Net Income (TTM)', value: formatCurrencyCompact(m.netIncomeTTM) },
    { label: 'Profit Margin', value: formatPercent(m.profitMargin) },
    { label: 'Diluted EPS (TTM)', value: formatPrice(m.epsDilutedTTM, stock.currency) },
    { label: 'Debt-to-Equity', value: formatRatio(m.debtToEquity) },
    { label: 'Revenue Growth (YoY)', value: formatPercent(m.revenueGrowthYoY, true) },
  ];

  return (
    <section id="overview" className="space-y-6">
      {/* Identity & Price Header */}
      <div className="rounded-lg border border-slate-800/80 bg-[#111824] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
                {stock.companyName}
              </h1>
              <span className="font-mono text-sm font-semibold text-slate-400">
                {stock.ticker}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400">
              <span>{stock.sector || 'Sector Unavailable'}</span>
              {stock.exchange && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{stock.exchange}</span>
                </>
              )}
              {stock.cik && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">CIK {stock.cik}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Retrieved {formatDateTime(stock.retrievedAt)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div className="text-left lg:text-right">
              <div className="font-mono tabular-nums text-3xl font-bold text-slate-50">
                {formatPrice(stock.latestPrice, stock.currency)}
              </div>
              <div
                className={`mt-1 inline-flex items-center gap-1.5 font-mono tabular-nums text-xs font-medium ${
                  stock.priceChange === null
                    ? 'text-slate-400'
                    : isPositive
                    ? 'text-emerald-400'
                    : 'text-red-400'
                }`}
              >
                {stock.priceChange !== null &&
                  (isPositive ? (
                    <TrendingUp className="w-3.5 h-3.5" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5" />
                  ))}
                <span>
                  {stock.priceChange !== null
                    ? `${stock.priceChange >= 0 ? '+' : ''}${stock.priceChange.toFixed(
                        2
                      )} (${formatPercent(stock.priceChangePercent, true)})`
                    : 'Change Unavailable'}
                </span>
                {stock.fiftyTwoWeekLow !== null && stock.fiftyTwoWeekHigh !== null && (
                  <span className="text-slate-500 ml-2">
                    52W {formatPrice(stock.fiftyTwoWeekLow, stock.currency)} –{' '}
                    {formatPrice(stock.fiftyTwoWeekHigh, stock.currency)}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onStartDebate}
              disabled={debateRunning}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-400 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Play className="w-4 h-4 fill-current" />
              {debateRunning
                ? 'Running AI Debate...'
                : hasDebateResult
                ? 'Re-Run AI Debate'
                : 'Start AI Debate'}
            </button>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>{stock.dataDelayNotice}</span>
          {stock.marketTimestamp && (
            <span className="font-mono tabular-nums text-slate-500">
              Quote Timestamp: {formatDateTime(stock.marketTimestamp)}
            </span>
          )}
        </div>

        {stock.warnings.length > 0 && (
          <div className="mt-3 pt-3 border-t border-amber-500/20 text-xs text-amber-300 space-y-1">
            {stock.warnings.map((w, i) => (
              <div key={i}>Notice: {w}</div>
            ))}
          </div>
        )}
      </div>

      {/* 8-Cell Financial Metric Strip (1px hairline grid, single-elevation) */}
      <div className="rounded-lg border border-slate-800/80 bg-[#111824] grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-800/80">
        {metricCells.map((cell, idx) => (
          <div
            key={cell.label}
            className={`p-4 ${idx >= 4 ? 'sm:border-t sm:border-slate-800/80' : ''}`}
          >
            <div className="text-xs text-slate-400">{cell.label}</div>
            <div className="mt-1.5 font-mono tabular-nums text-lg font-semibold text-slate-100">
              {cell.value}
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Financial Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-lg border border-slate-800/80 bg-[#111824] p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Historical Stock Price
              </h2>
              <p className="text-xs text-slate-400">
                Daily close and volume trajectory · Delayed market feed
              </p>
            </div>
            <div className="inline-flex items-center p-0.5 rounded-md bg-[#090D14] border border-slate-800">
              {RANGES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onRangeChange(r.id)}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    range === r.id
                      ? 'bg-slate-800 text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <StockPriceChart
            data={stock.priceHistory}
            currency={stock.currency}
            isPositive={isPositive}
          />
        </div>

        <div className="lg:col-span-5 rounded-lg border border-slate-800/80 bg-[#111824] p-5 flex flex-col justify-between">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-100">
              Revenue & Earnings Trends
            </h2>
            <p className="text-xs text-slate-400">
              Audited GAAP figures extracted from SEC EDGAR XBRL filings
            </p>
          </div>

          <FundamentalsTrendChart
            annual={stock.annualTrends}
            quarterly={stock.quarterlyTrends}
          />
        </div>
      </div>
    </section>
  );
};
