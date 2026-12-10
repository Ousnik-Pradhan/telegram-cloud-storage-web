import React, { useState } from 'react';
import { ExpandableDataTable } from '../ExpandableDataTable';

export interface CategorySlice {
  category: string;
  count: number;
  sizeMB: number;
  sharePercent: number;
}

export interface ActivityDayPoint {
  label: string;
  uploads: number;
  downloads: number;
  volumeMB: number;
}

export interface SizeBucketPoint {
  bucket: string;
  count: number;
  totalMB: number;
}

const SERIES_COLORS = [
  'var(--violet-500)',
  'var(--vermilion)',
  'var(--magenta)',
  'var(--ink)',
  'var(--violet-300)',
  'var(--neutral-data)',
];

export const StackedCategoryBarChart: React.FC<{
  data: CategorySlice[];
  sourceLabel: string;
}> = ({ data, sourceLabel }) => {
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);
  const totalCount = data.reduce((acc, d) => acc + d.count, 0);

  return (
    <div>
      <div
        className="w-full h-11 flex border overflow-hidden"
        style={{ borderColor: 'var(--ink)', background: 'var(--paper-raised)' }}
        role="img"
        aria-label="File distribution by type 100 percent stacked bar"
      >
        {totalCount === 0 ? (
          <div className="w-full h-full flex items-center justify-center font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
            No files recorded yet
          </div>
        ) : (
          data
            .filter((d) => d.count > 0)
            .map((slice, idx) => {
              const pct = (slice.count / totalCount) * 100;
              const isDim = hoveredCat && hoveredCat !== slice.category;
              return (
                <button
                  key={slice.category}
                  type="button"
                  onMouseEnter={() => setHoveredCat(slice.category)}
                  onMouseLeave={() => setHoveredCat(null)}
                  onFocus={() => setHoveredCat(slice.category)}
                  onBlur={() => setHoveredCat(null)}
                  className="h-full border-0 p-0 cursor-pointer transition-opacity relative flex items-center justify-center"
                  style={{
                    width: `${pct}%`,
                    background: SERIES_COLORS[idx % SERIES_COLORS.length],
                    opacity: isDim ? 0.35 : 1,
                  }}
                  title={`${slice.category}: ${slice.count} files (${pct.toFixed(1)}%)`}
                  aria-label={`${slice.category}: ${slice.count} files, ${pct.toFixed(1)}%`}
                >
                  {pct >= 12 && (
                    <span
                      className="font-mono-meta text-[11px] font-semibold"
                      style={{ color: 'var(--white)' }}
                    >
                      {Math.round(pct)}%
                    </span>
                  )}
                </button>
              );
            })
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-3">
        {data.map((slice, idx) => {
          const isActive = hoveredCat === slice.category;
          return (
            <button
              key={slice.category}
              type="button"
              onMouseEnter={() => setHoveredCat(slice.category)}
              onMouseLeave={() => setHoveredCat(null)}
              className="inline-flex items-center gap-1.5 text-[12px] cursor-pointer bg-transparent border-0 p-0"
              style={{
                color: isActive ? 'var(--ink)' : 'var(--ink-2)',
                fontWeight: isActive ? 600 : 400,
              }}
            >
              <span
                className="inline-block w-2.5 h-2.5 shrink-0"
                style={{ background: SERIES_COLORS[idx % SERIES_COLORS.length] }}
              />
              <span>{slice.category}</span>
              <span className="font-mono-meta text-[11px] tabular-nums" style={{ color: 'var(--ink-3)' }}>
                ({slice.count})
              </span>
            </button>
          );
        })}
      </div>

      <ExpandableDataTable
        caption="File distribution broken down by inferred MIME category and total stored volume."
        sourceLabel={sourceLabel}
        rows={data}
        csvFilename="file-category-distribution.csv"
        columns={[
          { key: 'cat', label: 'Category', render: (r) => r.category, csvValue: (r) => r.category },
          {
            key: 'count',
            label: 'Files',
            align: 'right',
            render: (r) => <span className="tabular-nums">{r.count}</span>,
            csvValue: (r) => r.count,
          },
          {
            key: 'share',
            label: 'Share %',
            align: 'right',
            render: (r) => <span className="tabular-nums">{r.sharePercent.toFixed(1)}%</span>,
            csvValue: (r) => r.sharePercent.toFixed(1),
          },
          {
            key: 'size',
            label: 'Volume (MB)',
            align: 'right',
            render: (r) => <span className="tabular-nums">{r.sizeMB.toFixed(2)} MB</span>,
            csvValue: (r) => r.sizeMB.toFixed(2),
          },
        ]}
      />
    </div>
  );
};

export const UploadActivityAreaChart: React.FC<{
  data: ActivityDayPoint[];
  sourceLabel: string;
}> = ({ data, sourceLabel }) => {
  const [showUploads, setShowUploads] = useState(true);
  const [showDownloads, setShowDownloads] = useState(true);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 620;
  const height = 220;
  const pad = { top: 18, right: 20, bottom: 32, left: 36 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = Math.max(
    4,
    ...data.map((d) => Math.max(showUploads ? d.uploads : 0, showDownloads ? d.downloads : 0))
  );

  const getX = (i: number) =>
    data.length <= 1 ? pad.left + plotW / 2 : pad.left + (i / (data.length - 1)) * plotW;
  const getY = (val: number) => pad.top + plotH - (val / maxVal) * plotH;

  const buildPath = (vals: number[]) =>
    vals.map((v, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(v).toFixed(1)}`).join(' ');

  const buildArea = (vals: number[]) => {
    if (vals.length === 0) return '';
    const line = buildPath(vals);
    const lastX = getX(vals.length - 1).toFixed(1);
    const firstX = getX(0).toFixed(1);
    const baseY = (pad.top + plotH).toFixed(1);
    return `${line} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  };

  const hovered = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="seg-btn"
            aria-pressed={showUploads}
            onClick={() => setShowUploads((v) => !v)}
          >
            <span className="inline-block w-2.5 h-2.5" style={{ background: 'var(--violet-500)' }} />
            Uploads
          </button>
          <button
            type="button"
            className="seg-btn"
            aria-pressed={showDownloads}
            onClick={() => setShowDownloads((v) => !v)}
          >
            <span className="inline-block w-2.5 h-2.5" style={{ background: 'var(--vermilion)' }} />
            Downloads
          </button>
        </div>

        <span className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-2)' }}>
          {hovered
            ? `${hovered.label}: ${hovered.uploads} uploads · ${hovered.downloads} downloads · ${hovered.volumeMB.toFixed(1)} MB`
            : 'Hover data points to inspect daily activity'}
        </span>
      </div>

      <div className="border p-3" style={{ borderColor: 'var(--rule)', background: 'var(--paper-raised)' }}>
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block" role="img" aria-label="Upload and download activity over time">
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = pad.top + plotH * (1 - t);
            const labelVal = Math.round(maxVal * t);
            return (
              <g key={t}>
                <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="var(--rule)" strokeDasharray="2 3" />
                <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="10" fill="var(--ink-3)">
                  {labelVal}
                </text>
              </g>
            );
          })}

          {showUploads && (
            <>
              <path d={buildArea(data.map((d) => d.uploads))} fill="var(--violet-300)" opacity="0.28" />
              <path d={buildPath(data.map((d) => d.uploads))} fill="none" stroke="var(--violet-500)" strokeWidth="2.2" />
            </>
          )}

          {showDownloads && (
            <path
              d={buildPath(data.map((d) => d.downloads))}
              fill="none"
              stroke="var(--vermilion)"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
          )}

          {data.map((pt, i) => {
            const x = getX(i);
            return (
              <g key={pt.label}>
                {hoverIdx === i && (
                  <line x1={x} y1={pad.top} x2={x} y2={pad.top + plotH} stroke="var(--ink)" strokeWidth="1" />
                )}
                {showUploads && (
                  <circle cx={x} cy={getY(pt.uploads)} r={hoverIdx === i ? 5 : 3.5} fill="var(--violet-500)" />
                )}
                {showDownloads && (
                  <circle cx={x} cy={getY(pt.downloads)} r={hoverIdx === i ? 5 : 3.5} fill="var(--vermilion)" />
                )}
                <text x={x} y={height - 10} textAnchor="middle" fontSize="10" fill="var(--ink-2)">
                  {pt.label}
                </text>
                <rect
                  x={x - plotW / Math.max(data.length * 2, 1)}
                  y={pad.top}
                  width={plotW / Math.max(data.length, 1)}
                  height={plotH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverIdx(i)}
                  onMouseLeave={() => setHoverIdx(null)}
                />
              </g>
            );
          })}
        </svg>
      </div>

      <ExpandableDataTable
        caption="Daily upload and retrieval counts paired with total transferred megabytes."
        sourceLabel={sourceLabel}
        rows={data}
        csvFilename="upload-activity-timeline.csv"
        columns={[
          { key: 'day', label: 'Period', render: (r) => r.label, csvValue: (r) => r.label },
          {
            key: 'uploads',
            label: 'Uploads',
            align: 'right',
            render: (r) => <span className="tabular-nums">{r.uploads}</span>,
            csvValue: (r) => r.uploads,
          },
          {
            key: 'downloads',
            label: 'Downloads',
            align: 'right',
            render: (r) => <span className="tabular-nums">{r.downloads}</span>,
            csvValue: (r) => r.downloads,
          },
          {
            key: 'vol',
            label: 'Volume (MB)',
            align: 'right',
            render: (r) => <span className="tabular-nums">{r.volumeMB.toFixed(2)}</span>,
            csvValue: (r) => r.volumeMB.toFixed(2),
          },
        ]}
      />
    </div>
  );
};

export const WaffleStorageUtilization: React.FC<{
  primaryLabel: string;
  percentValue: number;
  caption: string;
}> = ({ primaryLabel, percentValue, caption }) => {
  const filledCount = Math.min(100, Math.max(0, Math.round(percentValue)));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] items-end gap-6 pt-2">
      <div>
        <div
          className="grid grid-cols-10 gap-[3px] border p-3"
          style={{ borderColor: 'var(--ink)', background: 'var(--paper-raised)' }}
          role="img"
          aria-label={`${filledCount} percent waffle utilization grid`}
        >
          {Array.from({ length: 100 }).map((_, idx) => {
            const active = idx < filledCount;
            return (
              <div
                key={idx}
                className="aspect-square w-full transition-colors"
                style={{
                  background: active ? 'var(--violet-500)' : 'var(--neutral-data)',
                }}
              />
            );
          })}
        </div>
        <p className="mt-2 font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
          10 × 10 unit grid · Each square represents 1% share of indexed storage
        </p>
      </div>

      <div className="flex flex-col items-start min-w-[140px]">
        <div className="relative h-[165px] w-[120px] flex items-end">
          <span
            className="rot-num-text"
            style={{ color: 'var(--ink)', position: 'relative', left: '4px', bottom: '4px' }}
          >
            {filledCount}%
          </span>
        </div>
        <span className="text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>
          {primaryLabel}
        </span>
        <span className="text-[12px] leading-snug max-w-[22ch]" style={{ color: 'var(--ink-2)' }}>
          {caption}
        </span>
      </div>
    </div>
  );
};

export const SizeDistributionBars: React.FC<{
  buckets: SizeBucketPoint[];
  sourceLabel: string;
}> = ({ buckets, sourceLabel }) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const maxCount = Math.max(1, ...buckets.map((b) => b.count));

  const active = buckets[selectedIdx] || buckets[0];

  return (
    <div>
      <div
        className="grid gap-0 items-end border-b-[1.5px] h-[220px]"
        style={{
          borderColor: 'var(--ink)',
          gridTemplateColumns: `repeat(${Math.max(1, buckets.length)}, minmax(0, 1fr))`,
        }}
      >
        {buckets.map((b, idx) => {
          const ratio = b.count === 0 ? 0.08 : Math.max(0.18, b.count / maxCount);
          const isSelected = idx === selectedIdx;
          const fillColor =
            idx === 0
              ? 'var(--violet-400)'
              : idx === 1
                ? 'var(--violet-500)'
                : idx === 2
                  ? 'var(--vermilion)'
                  : 'var(--magenta)';

          return (
            <button
              key={b.bucket}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className="relative h-full bg-transparent border-0 p-0 cursor-pointer flex items-end text-left"
              aria-pressed={isSelected}
              aria-label={`${b.bucket}: ${b.count} files`}
            >
              <div
                className="w-full transition-all duration-300 relative flex items-end px-2 pb-2"
                style={{
                  height: `${Math.round(ratio * 100)}%`,
                  background: fillColor,
                  opacity: isSelected ? 1 : 0.78,
                  outline: isSelected ? '2px solid var(--ink)' : 'none',
                  outlineOffset: '-2px',
                }}
              >
                <span
                  className="font-mono-meta text-[26px] sm:text-[32px] font-medium leading-none tabular-nums"
                  style={{ color: 'var(--white)' }}
                >
                  {b.count}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div
        className="grid pt-2"
        style={{
          gridTemplateColumns: `repeat(${Math.max(1, buckets.length)}, minmax(0, 1fr))`,
        }}
      >
        {buckets.map((b, idx) => (
          <div key={b.bucket} className="pr-2">
            <div
              className="text-[12px] font-medium"
              style={{ color: idx === selectedIdx ? 'var(--violet-ink)' : 'var(--ink)' }}
            >
              {b.bucket}
            </div>
            <div className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
              {b.totalMB.toFixed(2)} MB
            </div>
          </div>
        ))}
      </div>

      {active && (
        <p className="mt-3 text-[13px]" style={{ color: 'var(--ink-2)' }}>
          Selected bucket <strong style={{ color: 'var(--ink)' }}>{active.bucket}</strong>:{' '}
          <span className="tabular-nums font-medium">{active.count}</span> files totaling{' '}
          <span className="tabular-nums font-medium">{active.totalMB.toFixed(2)} MB</span>.
        </p>
      )}

      <ExpandableDataTable
        caption="File count and total payload weight grouped by size tier."
        sourceLabel={sourceLabel}
        rows={buckets}
        csvFilename="upload-size-distribution.csv"
        columns={[
          { key: 'bucket', label: 'Size Bucket', render: (r) => r.bucket, csvValue: (r) => r.bucket },
          {
            key: 'count',
            label: 'File Count',
            align: 'right',
            render: (r) => <span className="tabular-nums">{r.count}</span>,
            csvValue: (r) => r.count,
          },
          {
            key: 'mb',
            label: 'Total MB',
            align: 'right',
            render: (r) => <span className="tabular-nums">{r.totalMB.toFixed(2)}</span>,
            csvValue: (r) => r.totalMB.toFixed(2),
          },
        ]}
      />
    </div>
  );
};

export const ActivityHeatmapGrid: React.FC<{
  hours: string[];
  rows: Array<{ day: string; values: number[] }>;
  sourceLabel: string;
}> = ({ hours, rows, sourceLabel }) => {
  const [threshold, setThreshold] = useState(0);
  const [selectedCell, setSelectedCell] = useState<{
    category: string;
    window: string;
    value: number;
  } | null>(null);

  const cellColors = [
    { bg: 'var(--violet-100)', fg: 'var(--ink)' },
    { bg: 'var(--violet-200)', fg: 'var(--ink)' },
    { bg: 'var(--violet-300)', fg: 'var(--ink)' },
    { bg: 'var(--violet-400)', fg: 'var(--on-violet)' },
    { bg: 'var(--violet-500)', fg: 'var(--white)' },
    { bg: 'var(--violet-600)', fg: 'var(--white)' },
  ];

  const getStepStyle = (val: number) => {
    if (val < threshold) return { bg: 'var(--neutral-data)', fg: 'var(--ink-3)' };
    if (val <= 1) return cellColors[0];
    if (val <= 3) return cellColors[1];
    if (val <= 5) return cellColors[2];
    if (val <= 7) return cellColors[3];
    if (val <= 8) return cellColors[4];
    return cellColors[5];
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-[12px] font-medium" style={{ color: 'var(--ink)' }}>
          <span>Highlight threshold ≥</span>
          <input
            type="range"
            min={0}
            max={9}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="w-28 cursor-pointer accent-[var(--violet-ink)]"
          />
          <span className="font-mono-meta tabular-nums">{threshold} ops</span>
        </label>

        <span className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-2)' }}>
          {selectedCell
            ? `${selectedCell.category} (${selectedCell.window} UTC): ${selectedCell.value} operations`
            : 'Click any cell to inspect window count'}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[460px] border-separate border-spacing-[2px]">
          <thead>
            <tr>
              <th className="text-left font-mono-meta text-[11px] font-medium py-1 pr-2" style={{ color: 'var(--ink-2)' }}>
                Category
              </th>
              {hours.map((h) => (
                <th key={h} className="text-center font-mono-meta text-[11px] font-medium py-1" style={{ color: 'var(--ink-2)' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.day}>
                <td className="text-[13px] font-medium pr-3 whitespace-nowrap" style={{ color: 'var(--ink)' }}>
                  {r.day}
                </td>
                {r.values.map((v, idx) => {
                  const tone = getStepStyle(v);
                  return (
                    <td key={idx}>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedCell({ category: r.day, window: hours[idx], value: v })
                        }
                        className="w-full h-9 border-0 font-mono-meta text-[12px] font-medium tabular-nums cursor-pointer transition-opacity hover:opacity-85"
                        style={{ background: tone.bg, color: tone.fg }}
                      >
                        {v}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ExpandableDataTable
        caption="Time-of-day activity matrix by file category (UTC intervals)."
        sourceLabel={sourceLabel}
        rows={rows}
        csvFilename="activity-heatmap.csv"
        columns={[
          { key: 'day', label: 'Category', render: (r) => r.day, csvValue: (r) => r.day },
          ...hours.map((h, i) => ({
            key: h,
            label: h,
            align: 'right' as const,
            render: (r: { day: string; values: number[] }) => <span className="tabular-nums">{r.values[i]}</span>,
            csvValue: (r: { day: string; values: number[] }) => r.values[i],
          })),
        ]}
      />
    </div>
  );
};
