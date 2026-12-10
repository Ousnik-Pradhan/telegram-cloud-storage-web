import React, { useEffect, useState } from 'react';
import { X, Download, File as FileIcon } from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import type { StoredFileRecord } from '../../types/storage';

interface FilePreviewModalProps {
  file: StoredFileRecord | null;
  onClose: () => void;
  onDownload: (file: StoredFileRecord) => void;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({
  file,
  onClose,
  onDownload,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);

  useEffect(() => {
    if (!file) return;
    let active = true;
    let createdUrl: string | null = null;

    const isImage =
      file.mimeType.startsWith('image/') ||
      /\.(png|jpe?g|webp|gif|svg)$/i.test(file.fileName);
    const isPdf =
      file.mimeType === 'application/pdf' || /\.pdf$/i.test(file.fileName);
    const isText =
      file.mimeType.startsWith('text/') ||
      file.mimeType.includes('json') ||
      /\.(txt|md|json|sql|csv|py|ts|tsx|js|jsx|html|css|ya?ml|log)$/i.test(file.fileName);

    setObjectUrl(null);
    setTextContent(null);
    setError(null);

    if (!isImage && !isPdf && !isText) {
      return;
    }

    setLoading(true);
    apiClient
      .fetchFileBlob(file, true)
      .then(async ({ blob }) => {
        if (!active) return;
        if (isText) {
          const txt = await blob.text();
          if (active) setTextContent(txt.slice(0, 120000));
        } else {
          createdUrl = URL.createObjectURL(blob);
          if (active) setObjectUrl(createdUrl);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load preview.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [file]);

  if (!file) return null;

  const isImage =
    file.mimeType.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg)$/i.test(file.fileName);
  const isPdf = file.mimeType === 'application/pdf' || /\.pdf$/i.test(file.fileName);
  const isText =
    file.mimeType.startsWith('text/') ||
    file.mimeType.includes('json') ||
    /\.(txt|md|json|sql|csv|py|ts|tsx|js|jsx|html|css|ya?ml|log)$/i.test(file.fileName);

  return (
    <div
      className="fixed inset-0 z-[320] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`File preview: ${file.fileName}`}
    >
      <div
        className="fixed inset-0"
        style={{ background: 'var(--scrim)' }}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className="relative z-10 w-full max-w-4xl max-h-[90vh] flex flex-col border"
        style={{ borderColor: 'var(--ink)', background: 'var(--paper-raised)', color: 'var(--ink)' }}
      >
        <div
          className="flex h-[42px] shrink-0 items-center justify-between px-4 border-b"
          style={{ background: 'var(--band)', color: 'var(--white)', borderColor: 'var(--ink)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono-meta text-[11px] uppercase opacity-85 shrink-0">
              {file.category}
            </span>
            <span className="text-[13px] font-semibold truncate">{file.fileName}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onDownload(file)}
              className="inline-flex h-7 items-center gap-1.5 px-2.5 text-[11px] font-medium border cursor-pointer"
              style={{ borderColor: 'var(--band-hairline)', color: 'var(--white)' }}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-7 w-7 items-center justify-center border cursor-pointer"
              style={{ borderColor: 'var(--band-hairline)', color: 'var(--white)' }}
              aria-label="Close preview"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 border-b font-mono-meta text-[11px]"
          style={{ borderColor: 'var(--rule)', background: 'var(--paper)', color: 'var(--ink-2)' }}
        >
          <span>Size: {formatBytes(file.sizeBytes)}</span>
          <span>MIME: {file.mimeType}</span>
          <span>Msg #{file.telegramMessageId}</span>
          <span className="truncate max-w-[260px]">TG File ID: {file.telegramFileId}</span>
        </div>

        <div className="flex-1 min-h-[260px] overflow-auto p-4 sm:p-6">
          {loading && (
            <div className="py-16 text-center font-mono-meta text-[12px]" style={{ color: 'var(--ink-3)' }}>
              Fetching authenticated stream...
            </div>
          )}

          {error && (
            <div className="border p-4 text-[13px]" style={{ borderColor: 'var(--vermilion)', color: 'var(--vermilion-ink)' }}>
              {error}
            </div>
          )}

          {!loading && !error && isImage && objectUrl && (
            <div className="flex items-center justify-center">
              <img
                src={objectUrl}
                alt={file.fileName}
                referrerPolicy="no-referrer"
                className="max-h-[60vh] max-w-full object-contain border"
                style={{ borderColor: 'var(--rule)', background: 'var(--paper)' }}
              />
            </div>
          )}

          {!loading && !error && isPdf && objectUrl && (
            <iframe
              title={`PDF Preview: ${file.fileName}`}
              src={objectUrl}
              className="w-full h-[62vh] border"
              style={{ borderColor: 'var(--rule)', background: 'var(--paper)' }}
            />
          )}

          {!loading && !error && isText && textContent !== null && (
            <pre
              className="m-0 border p-4 font-mono-meta text-[12px] leading-relaxed overflow-x-auto whitespace-pre-wrap"
              style={{ borderColor: 'var(--rule)', background: 'var(--paper)', color: 'var(--ink)' }}
            >
              {textContent}
            </pre>
          )}

          {!loading && !error && !isImage && !isPdf && !isText && (
            <div className="py-12 flex flex-col items-center text-center gap-3">
              <div
                className="h-14 w-14 flex items-center justify-center border"
                style={{ borderColor: 'var(--ink)', background: 'var(--paper)' }}
              >
                <FileIcon className="h-6 w-6" style={{ color: 'var(--violet-ink)' }} />
              </div>
              <div className="text-[16px] font-semibold" style={{ color: 'var(--ink)' }}>
                Binary format preview unavailable
              </div>
              <p className="text-[13px] max-w-md" style={{ color: 'var(--ink-2)' }}>
                Files of type <code className="font-mono-meta">{file.mimeType}</code> cannot be
                rendered inline. Download the authenticated stream to open locally.
              </p>
              <button
                type="button"
                onClick={() => onDownload(file)}
                className="folio-btn folio-btn--primary mt-2"
              >
                <Download className="h-4 w-4" />
                <span>Download {file.fileName}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
