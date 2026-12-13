'use client';

import { useState } from 'react';
import { TrendingUp, TrendingDown, Minus, Award } from 'lucide-react';

export function MasteryBadge({ level, size = 'sm' }) {
  const styles = {
    'Chapter Mastered':
      'bg-emerald-100 text-emerald-800 border-emerald-300',
    'Good Understanding':
      'bg-indigo-100 text-indigo-800 border-indigo-300',
    Developing:
      'bg-amber-100 text-amber-800 border-amber-300',
    Beginner:
      'bg-orange-100 text-orange-800 border-orange-300',
    'Needs Significant Improvement':
      'bg-rose-100 text-rose-800 border-rose-300',
    'Not Started':
      'bg-slate-100 text-slate-600 border-slate-200',
  };

  const cls =
    styles[level] || 'bg-slate-100 text-slate-700 border-slate-200';
  const sizeCls =
    size === 'md'
      ? 'px-3 py-1 text-xs font-bold'
      : 'px-2.5 py-0.5 text-[11px] font-bold';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border ${cls} ${sizeCls}`}
    >
      {level === 'Chapter Mastered' && <Award className="w-3.5 h-3.5" />}
      {level || 'Not Started'}
    </span>
  );
}

export function TrendBadge({ trend, delta = 0 }) {
  if (trend === 'IMPROVING') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <TrendingUp className="w-3.5 h-3.5" />
        Improving {delta > 0 ? `(+${delta}%)` : ''}
      </span>
    );
  }
  if (trend === 'DECLINING') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
        <TrendingDown className="w-3.5 h-3.5" />
        Declining {delta < 0 ? `(${delta}%)` : ''}
      </span>
    );
  }
  if (trend === 'STABLE') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
        <Minus className="w-3.5 h-3.5" />
        Stable ({delta >= 0 ? `+${delta}%` : `${delta}%`})
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
      First Attempt
    </span>
  );
}

export function AttemptProgressionChart({
  data = [],
  height = 220,
  emptyMessage = 'Attempt at least 1 quiz to see your performance improvement graph.',
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!Array.isArray(data) || data.length === 0) {
    return (
      <div className="py-12 px-4 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  const width = 640;
  const padLeft = 42;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 34;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const points = data.map((item, idx) => {
    const pct = Math.max(0, Math.min(100, Number(item.percentage) || 0));
    const x =
      data.length === 1
        ? padLeft + chartW / 2
        : padLeft + (idx / (data.length - 1)) * chartW;
    const y = padTop + chartH - (pct / 100) * chartH;
    return { ...item, idx, pct, x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
          padTop + chartH
        ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + chartH).toFixed(
          1,
        )} Z`
      : '';

  const thresholds = [
    { val: 90, label: '90%', color: '#10b981' },
    { val: 75, label: '75%', color: '#6366f1' },
    { val: 60, label: '60%', color: '#f59e0b' },
    { val: 40, label: '40%', color: '#f43f5e' },
  ];

  const activePoint =
    hoveredIdx !== null && points[hoveredIdx]
      ? points[hoveredIdx]
      : points[points.length - 1];

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[340px]"
          role="img"
          aria-label="Quiz performance progression chart"
        >
          <defs>
            <linearGradient id="ppAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal threshold gridlines */}
          {[0, 40, 60, 75, 90, 100].map((val) => {
            const y = padTop + chartH - (val / 100) * chartH;
            const t = thresholds.find((th) => th.val === val);
            return (
              <g key={val}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={t ? t.color : '#e2e8f0'}
                  strokeOpacity={t ? 0.35 : 0.8}
                  strokeDasharray={t ? '4 4' : undefined}
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#64748b"
                  fontWeight="600"
                >
                  {val}%
                </text>
              </g>
            );
          })}

          {/* Area fill */}
          {areaPath && <path d={areaPath} fill="url(#ppAreaGrad)" />}

          {/* Connecting line */}
          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="#4f46e5"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Data points */}
          {points.map((p) => {
            const isSelected = activePoint && activePoint.idx === p.idx;
            const dotColor =
              p.pct >= 90
                ? '#059669'
                : p.pct >= 75
                  ? '#4f46e5'
                  : p.pct >= 60
                    ? '#d97706'
                    : '#e11d48';
            return (
              <g
                key={p.idx}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(p.idx)}
                onClick={() => setHoveredIdx(p.idx)}
              >
                {isSelected && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="11"
                    fill={dotColor}
                    fillOpacity="0.18"
                  />
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isSelected ? '6.5' : '5'}
                  fill="#ffffff"
                  stroke={dotColor}
                  strokeWidth="3"
                />
                <text
                  x={p.x}
                  y={p.y - 11}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="#0f172a"
                >
                  {p.pct}%
                </text>
                <text
                  x={p.x}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="600"
                  fill="#64748b"
                >
                  {p.label || `Att ${p.attemptNumber || p.idx + 1}`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Attempt Detail Bar */}
      {activePoint && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-900">
              Attempt #{activePoint.attemptNumber || activePoint.idx + 1}:{' '}
              {activePoint.pct}%
            </span>
            {activePoint.subject && (
              <span className="text-slate-600">
                • {activePoint.subject}
                {activePoint.chapter ? ` (${activePoint.chapter})` : ''}
              </span>
            )}
            {activePoint.isAdaptive && (
              <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-bold text-[10px]">
                Adaptive AI
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-500">
            {activePoint.difficulty && (
              <span>Difficulty: {activePoint.difficulty}</span>
            )}
            {activePoint.date || activePoint.createdAt ? (
              <span>
                {new Date(
                  activePoint.date || activePoint.createdAt,
                ).toLocaleDateString()}
              </span>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

export function SkillBreakdownChart({
  skills = [],
  emptyMessage = 'Complete a quiz to see skill-wise accuracy across Definitions, Formulas, Concepts & Numericals.',
}) {
  if (!Array.isArray(skills) || skills.length === 0) {
    return (
      <div className="py-8 px-4 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {skills.map((s) => {
        const acc = Math.max(0, Math.min(100, Number(s.accuracy) || 0));
        const barColor =
          acc >= 80
            ? 'bg-emerald-500'
            : acc >= 60
              ? 'bg-amber-500'
              : 'bg-rose-500';
        const badgeCls =
          acc >= 80
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
            : acc >= 60
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-rose-50 text-rose-700 border-rose-200';
        const total = s.attempted ?? s.total ?? 0;

        return (
          <div key={s.category} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-bold text-slate-800 truncate">
                  {s.category}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeCls}`}
                >
                  {acc >= 80 ? 'Strong' : acc >= 60 ? 'Developing' : 'Weak'}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {total > 0 && (
                  <span className="text-[11px] text-slate-500">
                    {s.correct || 0}/{total}
                  </span>
                )}
                <span className="font-bold text-slate-900 w-9 text-right">
                  {acc}%
                </span>
              </div>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                style={{ width: `${acc}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}