import React, { useState } from 'react';
import { Download, Table } from 'lucide-react';

export interface TableColumn<T> {
  key: string;
  label: string;
  align?: 'left' | 'right';
  render: (row: T) => React.ReactNode;
  csvValue: (row: T) => string | number;
}

interface ExpandableDataTableProps<T> {
  caption: string;
  sourceLabel?: string;
  rows: T[];
  columns: TableColumn<T>[];
  csvFilename?: string;
  defaultOpen?: boolean;
}

export function ExpandableDataTable<T>({
  caption,
  sourceLabel,
  rows,
  columns,
  csvFilename = 'tgcloud-data.csv',
  defaultOpen = false,
}: ExpandableDataTableProps<T>) {
  const [open, setOpen] = useState(defaultOpen);

  const exportCsv = () => {
    const header = columns.map((c) => `"${c.label.replace(/"/g, '""')}"`).join(',');
    const body = rows
      .map((row) =>
        columns
          .map((c) => {
            const val = String(c.csvValue(row) ?? '').replace(/"/g, '""');
            return `"${val}"`;
          })
          .join(',')
      )
      .join('\n');
    const blob = new Blob([`${header}\n${body}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = csvFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mt-4 pt-3 border-t" style={{ borderColor: 'var(--rule)' }}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-[58ch]">
          <p className="text-[13px] font-medium leading-snug" style={{ color: 'var(--ink-2)' }}>
            {caption}
          </p>
          {sourceLabel && (
            <p className="mt-1 font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
              {sourceLabel}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="seg-btn"
          >
            <Table className="h-3.5 w-3.5" />
            <span>{open ? 'Hide data table' : 'Show data table'}</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="seg-btn"
            aria-label={`Export ${csvFilename}`}
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {open && (
        <div className="mt-3 overflow-x-auto border-t" style={{ borderColor: 'var(--ink)' }}>
          <table className="data-table">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col.key} className={col.align === 'right' ? 'is-num' : ''}>
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={idx}>
                  {columns.map((col) => (
                    <td key={col.key} className={col.align === 'right' ? 'is-num' : ''}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
