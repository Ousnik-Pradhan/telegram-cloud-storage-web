import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Eye,
  FileText,
  FolderPlus,
  Grid as GridIcon,
  Info,
  LayoutList,
  LogOut,
  Search,
  Trash2,
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import type {
  AuthUser,
  DashboardStatsResponse,
  FileCategory,
  StorageFolder,
  StoredFileRecord,
} from '../../types/storage';
import {
  SizeDistributionBars,
  StackedCategoryBarChart,
  UploadActivityAreaChart,
  WaffleStorageUtilization,
} from '../charts/StorageCharts';
import { FilePreviewModal, formatBytes } from './FilePreviewModal';

interface DashboardWorkspaceProps {
  user: AuthUser;
  onLogout: () => Promise<void>;
  onOpenThemePanel: () => void;
  onNavigateLanding: () => void;
}

type DashboardTab = 'overview' | 'files' | 'upload' | 'analytics' | 'profile';
type SortField = 'uploadedAt' | 'fileName' | 'sizeBytes' | 'category';

const CATEGORIES: Array<'All' | FileCategory> = [
  'All',
  'Documents',
  'Images',
  'Code & Data',
  'Archives',
  'Media',
  'Other',
];

export const DashboardWorkspace: React.FC<DashboardWorkspaceProps> = ({
  user,
  onLogout,
  onOpenThemePanel,
  onNavigateLanding,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [files, setFiles] = useState<StoredFileRecord[]>([]);
  const [folders, setFolders] = useState<StorageFolder[]>([]);
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedFolderId, setSelectedFolderId] = useState<string | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | FileCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('uploadedAt');
  const [sortAsc, setSortAsc] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [uploadQueue, setUploadQueue] = useState<File[]>([]);
  const [targetFolderId, setTargetFolderId] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);

  const [previewFile, setPreviewFile] = useState<StoredFileRecord | null>(null);
  const [detailFile, setDetailFile] = useState<StoredFileRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [fileList, folderList, statsData] = await Promise.all([
        apiClient.getFiles(),
        apiClient.getFolders(),
        apiClient.getDashboardStats(),
      ]);
      setFiles(fileList);
      setFolders(folderList);
      setStats(statsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load workspace data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const showNotice = (kind: 'success' | 'error', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  };

  const handleUploadSubmit = async (filesToUpload: File[]) => {
    if (filesToUpload.length === 0) return;
    setUploading(true);
    setUploadPct(5);
    try {
      const uploaded = await apiClient.uploadFiles(
        filesToUpload,
        targetFolderId || null,
        (pct) => setUploadPct(pct)
      );
      setUploadQueue([]);
      await loadAll();
      showNotice(
        'success',
        `Uploaded ${uploaded.length} file${uploaded.length > 1 ? 's' : ''} and indexed metadata.`
      );
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setUploading(false);
      setUploadPct(0);
    }
  };

  const handleDownload = async (file: StoredFileRecord) => {
    try {
      const { blob, fileName } = await apiClient.fetchFileBlob(file, false);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      await loadAll();
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Download failed.');
    }
  };

  const handleDelete = async (fileId: string) => {
    try {
      await apiClient.deleteFile(fileId);
      setConfirmDeleteId(null);
      if (detailFile?.id === fileId) setDetailFile(null);
      await loadAll();
      showNotice('success', 'File removed from index.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Failed to delete file.');
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setCreatingFolder(true);
    try {
      const created = await apiClient.createFolder(newFolderName.trim());
      setFolders((prev) => [...prev, created]);
      setNewFolderName('');
      showNotice('success', `Folder "${created.name}" created.`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Could not create folder.');
    } finally {
      setCreatingFolder(false);
    }
  };

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = files.filter((f) => {
      if (selectedFolderId !== 'all' && f.folderId !== selectedFolderId) return false;
      if (categoryFilter !== 'All' && f.category !== categoryFilter) return false;
      if (
        q &&
        !f.fileName.toLowerCase().includes(q) &&
        !f.category.toLowerCase().includes(q) &&
        !f.folderName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'sizeBytes') cmp = a.sizeBytes - b.sizeBytes;
      else if (sortField === 'fileName') cmp = a.fileName.localeCompare(b.fileName);
      else if (sortField === 'category') cmp = a.category.localeCompare(b.category);
      else cmp = new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime();
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [files, selectedFolderId, categoryFilter, searchQuery, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredFiles.length / pageSize));
  const paginatedFiles = filteredFiles.slice((page - 1) * pageSize, page * pageSize);

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortAsc((v) => !v);
    else {
      setSortField(field);
      setSortAsc(field === 'fileName' || field === 'category');
    }
  };

  const topCategory = useMemo(() => {
    if (!stats || stats.totalFiles === 0) return { category: 'Documents', sharePercent: 0 };
    const sorted = [...stats.categoryBreakdown].sort((a, b) => b.count - a.count);
    return sorted[0];
  }, [stats]);

  return (
    <div className="pt-[40px] min-h-screen" style={{ background: 'var(--paper)' }}>
      <div className="spread-container py-6 lg:py-8">
        <div
          className="pb-4 mb-6 border-b flex flex-wrap items-center justify-between gap-4"
          style={{ borderColor: 'var(--ink)' }}
        >
          <div>
            <div className="font-mono-meta text-[11px] font-semibold" style={{ color: 'var(--violet-ink)' }}>
              AUTHENTICATED WORKSPACE · SERVER REST API
            </div>
            <h1 className="text-[26px] sm:text-[32px] font-normal tracking-[-0.025em]" style={{ color: 'var(--ink)' }}>
              Personal Cloud Storage
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('upload')}
              className="folio-btn folio-btn--primary"
            >
              <Upload className="h-4 w-4" />
              <span>Upload Files</span>
            </button>
            <button
              type="button"
              onClick={onNavigateLanding}
              className="folio-btn folio-btn--outline"
            >
              <span>Architecture Docs</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="folio-btn folio-btn--outline"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {toast && (
          <div
            role="status"
            className="mb-5 border px-4 py-3 flex items-center justify-between gap-3 text-[13px]"
            style={{
              borderColor: toast.kind === 'error' ? 'var(--vermilion)' : 'var(--violet-500)',
              background: 'var(--paper-raised)',
              color: toast.kind === 'error' ? 'var(--vermilion-ink)' : 'var(--ink)',
            }}
          >
            <div className="flex items-center gap-2">
              {toast.kind === 'error' ? (
                <AlertCircle className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--violet-ink)' }} />
              )}
              <span>{toast.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="bg-transparent border-0 p-1 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-3 space-y-6">
            <nav
              aria-label="Dashboard sections"
              className="border flex lg:flex-col overflow-x-auto"
              style={{ borderColor: 'var(--ink)', background: 'var(--paper-raised)' }}
            >
              {(
                [
                  { id: 'overview', label: '01. Overview' },
                  { id: 'files', label: '02. File Library' },
                  { id: 'upload', label: '03. Upload Center' },
                  { id: 'analytics', label: '04. Storage Analytics' },
                  { id: 'profile', label: '05. Profile & Settings' },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className="px-4 py-3 text-left text-[13px] font-medium whitespace-nowrap border-r lg:border-r-0 lg:border-b last:border-0 cursor-pointer transition-colors"
                    style={{
                      borderColor: 'var(--rule)',
                      background: active ? 'var(--ink)' : 'transparent',
                      color: active ? 'var(--paper)' : 'var(--ink)',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            <div className="border p-4" style={{ borderColor: 'var(--rule)', background: 'var(--paper-raised)' }}>
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono-meta text-[11px] uppercase tracking-wider" style={{ color: 'var(--ink-3)' }}>
                  Logical Folders
                </span>
                <span className="font-mono-meta text-[11px] tabular-nums" style={{ color: 'var(--ink-3)' }}>
                  {folders.length}
                </span>
              </div>

              <div className="space-y-1 mb-4">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFolderId('all');
                    setPage(1);
                    setActiveTab('files');
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 text-[13px] cursor-pointer border-0 text-left"
                  style={{
                    background: selectedFolderId === 'all' ? 'var(--paper)' : 'transparent',
                    color: selectedFolderId === 'all' ? 'var(--violet-ink)' : 'var(--ink)',
                    fontWeight: selectedFolderId === 'all' ? 600 : 400,
                  }}
                >
                  <span>All Files</span>
                  <span className="font-mono-meta text-[11px] tabular-nums">{files.length}</span>
                </button>

                {folders.map((fld) => {
                  const count = files.filter((f) => f.folderId === fld.id).length;
                  const active = selectedFolderId === fld.id;
                  return (
                    <button
                      key={fld.id}
                      type="button"
                      onClick={() => {
                        setSelectedFolderId(fld.id);
                        setPage(1);
                        setActiveTab('files');
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 text-[13px] cursor-pointer border-0 text-left"
                      style={{
                        background: active ? 'var(--paper)' : 'transparent',
                        color: active ? 'var(--violet-ink)' : 'var(--ink)',
                        fontWeight: active ? 600 : 400,
                      }}
                    >
                      <span className="truncate">{fld.name}</span>
                      <span className="font-mono-meta text-[11px] tabular-nums">{count}</span>
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleCreateFolder} className="flex gap-1.5">
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="New folder name"
                  aria-label="New folder name"
                  className="flex-1 min-w-0 h-8 px-2.5 border text-[12px]"
                  style={{ borderColor: 'var(--ink)', background: 'var(--paper)', color: 'var(--ink)' }}
                />
                <button
                  type="submit"
                  disabled={creatingFolder || !newFolderName.trim()}
                  className="h-8 px-2.5 border cursor-pointer inline-flex items-center justify-center"
                  style={{ borderColor: 'var(--ink)', background: 'var(--ink)', color: 'var(--paper)' }}
                  aria-label="Create folder"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </aside>

          <div className="lg:col-span-9 space-y-6">
            {error && (
              <div className="border p-4 text-[13px]" style={{ borderColor: 'var(--vermilion)', color: 'var(--vermilion-ink)' }}>
                {error}
              </div>
            )}

            {loading && !stats && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className="h-24 border animate-pulse" style={{ borderColor: 'var(--rule)', background: 'var(--paper-raised)' }} />
                  ))}
                </div>
                <div className="h-64 border animate-pulse" style={{ borderColor: 'var(--rule)', background: 'var(--paper-raised)' }} />
              </div>
            )}

            {!loading && activeTab === 'overview' && stats && (
              <div className="space-y-8">
                <div
                  className="border-t border-b grid grid-cols-2 lg:grid-cols-4"
                  style={{ borderTopColor: 'var(--ink)', borderBottomColor: 'var(--rule)' }}
                >
                  <div className="p-4 border-r border-b lg:border-b-0" style={{ borderColor: 'var(--rule)' }}>
                    <div className="font-mono-meta text-[11px] mb-1" style={{ color: 'var(--ink-3)' }}>
                      Total Files
                    </div>
                    <div className="text-[36px] font-normal tracking-tight tabular-nums leading-none" style={{ color: 'var(--ink)' }}>
                      {stats.totalFiles}
                    </div>
                  </div>

                  <div className="p-4 lg:border-r border-b lg:border-b-0" style={{ borderColor: 'var(--rule)' }}>
                    <div className="font-mono-meta text-[11px] mb-1" style={{ color: 'var(--ink-3)' }}>
                      Storage Used
                    </div>
                    <div className="text-[36px] font-normal tracking-tight tabular-nums leading-none" style={{ color: 'var(--ink)' }}>
                      {formatBytes(stats.totalBytes)}
                    </div>
                  </div>

                  <div className="p-4 border-r" style={{ borderColor: 'var(--rule)' }}>
                    <div className="font-mono-meta text-[11px] mb-1" style={{ color: 'var(--ink-3)' }}>
                      Active Categories
                    </div>
                    <div className="text-[36px] font-normal tracking-tight tabular-nums leading-none" style={{ color: 'var(--ink)' }}>
                      {stats.categoryBreakdown.filter((c) => c.count > 0).length}
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="font-mono-meta text-[11px] mb-1" style={{ color: 'var(--ink-3)' }}>
                      Logical Folders
                    </div>
                    <div className="text-[36px] font-normal tracking-tight tabular-nums leading-none" style={{ color: 'var(--ink)' }}>
                      {stats.folderCount}
                    </div>
                  </div>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const dropped = Array.from(e.dataTransfer.files);
                    if (dropped.length > 0) handleUploadSubmit(dropped);
                  }}
                  className="border p-5 flex flex-wrap items-center justify-between gap-4 transition-colors"
                  style={{
                    borderColor: isDragging ? 'var(--band)' : 'var(--ink)',
                    background: 'var(--paper-raised)',
                  }}
                >
                  <div>
                    <div className="text-[15px] font-semibold" style={{ color: 'var(--ink)' }}>
                      Quick Upload Dropzone
                    </div>
                    <p className="text-[13px]" style={{ color: 'var(--ink-2)' }}>
                      Drop files here or choose files to relay through the authenticated backend.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('upload')}
                    className="folio-btn folio-btn--ink"
                  >
                    <Upload className="h-4 w-4" />
                    <span>Open Upload Center</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 border p-5" style={{ borderColor: 'var(--rule)', background: 'var(--paper-raised)' }}>
                    <div className="flex items-center justify-between pb-3 mb-3 border-b" style={{ borderColor: 'var(--rule)' }}>
                      <h2 className="text-[16px] font-semibold" style={{ color: 'var(--ink)' }}>
                        Recently Uploaded Files
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('files')}
                        className="text-[12px] font-medium underline underline-offset-4 bg-transparent border-0 p-0 cursor-pointer"
                        style={{ color: 'var(--violet-ink)' }}
                      >
                        View all ({files.length})
                      </button>
                    </div>

                    {stats.recentFiles.length === 0 ? (
                      <p className="text-[13px] py-6" style={{ color: 'var(--ink-3)' }}>
                        No files uploaded yet. Use the Upload Center to add your first document or image.
                      </p>
                    ) : (
                      <div className="divide-y" style={{ borderColor: 'var(--rule)' }}>
                        {stats.recentFiles.map((f) => (
                          <div key={f.id} className="py-2.5 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-[13px] font-medium truncate" style={{ color: 'var(--ink)' }}>
                                {f.fileName}
                              </div>
                              <div className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
                                {f.category} · {formatBytes(f.sizeBytes)} · Msg #{f.telegramMessageId}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setPreviewFile(f)}
                                className="seg-btn"
                                aria-label={`Preview ${f.fileName}`}
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownload(f)}
                                className="seg-btn"
                                aria-label={`Download ${f.fileName}`}
                              >
                                <Download className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-5 border p-5" style={{ borderColor: 'var(--rule)', background: 'var(--paper-raised)' }}>
                    <h2 className="text-[16px] font-semibold pb-3 mb-3 border-b" style={{ borderColor: 'var(--rule)', color: 'var(--ink)' }}>
                      Recent Activity
                    </h2>
                    {stats.recentActivity.length === 0 ? (
                      <p className="text-[13px] py-6" style={{ color: 'var(--ink-3)' }}>
                        Activity events appear after uploads, downloads, or folder updates.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {stats.recentActivity.slice(0, 6).map((act) => (
                          <div key={act.id} className="pb-2.5 border-b last:border-0" style={{ borderColor: 'var(--rule)' }}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono-meta text-[11px] uppercase font-semibold" style={{ color: 'var(--violet-ink)' }}>
                                {act.action.replace('_', ' ')}
                              </span>
                              <span className="font-mono-meta text-[10px]" style={{ color: 'var(--ink-3)' }}>
                                {new Date(act.timestamp).toLocaleDateString()}
                              </span>
                            </div>
                            <div className="text-[13px] font-medium truncate" style={{ color: 'var(--ink)' }}>
                              {act.targetName}
                            </div>
                            <div className="text-[12px]" style={{ color: 'var(--ink-2)' }}>
                              {act.detail}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {!loading && activeTab === 'files' && (
              <div className="space-y-5">
                <div className="border p-4 space-y-3" style={{ borderColor: 'var(--ink)', background: 'var(--paper-raised)' }}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--ink-3)' }} />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setPage(1);
                        }}
                        placeholder="Search by file name, folder, or category..."
                        className="w-full h-9 pl-9 pr-3 border text-[13px]"
                        style={{ borderColor: 'var(--ink)', background: 'var(--paper)', color: 'var(--ink)' }}
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="seg-group" role="group" aria-label="Toggle view mode">
                        <button
                          type="button"
                          className="seg-btn"
                          aria-pressed={viewMode === 'table'}
                          onClick={() => setViewMode('table')}
                        >
                          <LayoutList className="h-3.5 w-3.5" />
                          <span>List</span>
                        </button>
                        <button
                          type="button"
                          className="seg-btn"
                          aria-pressed={viewMode === 'grid'}
                          onClick={() => setViewMode('grid')}
                        >
                          <GridIcon className="h-3.5 w-3.5" />
                          <span>Grid</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: 'var(--rule)' }}>
                    <div className="seg-group" role="group" aria-label="Filter files by category">
                      {CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          className="seg-btn"
                          aria-pressed={categoryFilter === cat}
                          onClick={() => {
                            setCategoryFilter(cat);
                            setPage(1);
                          }}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    <span className="font-mono-meta text-[11px] tabular-nums" style={{ color: 'var(--ink-3)' }}>
                      Showing {filteredFiles.length} of {files.length} files
                    </span>
                  </div>
                </div>

                {filteredFiles.length === 0 ? (
                  <div className="border p-10 text-center space-y-3" style={{ borderColor: 'var(--rule)', background: 'var(--paper-raised)' }}>
                    <div className="text-[17px] font-semibold" style={{ color: 'var(--ink)' }}>
                      No matching files found
                    </div>
                    <p className="text-[13px] max-w-md mx-auto" style={{ color: 'var(--ink-2)' }}>
                      {files.length === 0
                        ? 'Your personal library is currently empty. Upload files to index them in your cloud storage.'
                        : 'Try clearing your search query, switching folders, or selecting All categories.'}
                    </p>
                    <div className="pt-2 flex justify-center gap-2">
                      {files.length === 0 ? (
                        <button type="button" onClick={() => setActiveTab('upload')} className="folio-btn folio-btn--primary">
                          Upload First File
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            setCategoryFilter('All');
                            setSelectedFolderId('all');
                          }}
                          className="folio-btn folio-btn--outline"
                        >
                          Reset Filters
                        </button>
                      )}
                    </div>
                  </div>
                ) : viewMode === 'table' ? (
                  <div className="overflow-x-auto border-t" style={{ borderColor: 'var(--ink)', background: 'var(--paper-raised)' }}>
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>
                            <button type="button" onClick={() => toggleSort('fileName')} className="bg-transparent border-0 p-0 font-inherit cursor-pointer">
                              File Name {sortField === 'fileName' ? (sortAsc ? '↑' : '↓') : ''}
                            </button>
                          </th>
                          <th>
                            <button type="button" onClick={() => toggleSort('category')} className="bg-transparent border-0 p-0 font-inherit cursor-pointer">
                              Type {sortField === 'category' ? (sortAsc ? '↑' : '↓') : ''}
                            </button>
                          </th>
                          <th className="is-num">
                            <button type="button" onClick={() => toggleSort('sizeBytes')} className="bg-transparent border-0 p-0 font-inherit cursor-pointer">
                              Size {sortField === 'sizeBytes' ? (sortAsc ? '↑' : '↓') : ''}
                            </button>
                          </th>
                          <th>
                            <button type="button" onClick={() => toggleSort('uploadedAt')} className="bg-transparent border-0 p-0 font-inherit cursor-pointer">
                              Date Uploaded {sortField === 'uploadedAt' ? (sortAsc ? '↑' : '↓') : ''}
                            </button>
                          </th>
                          <th className="is-num">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedFiles.map((f) => (
                          <tr key={f.id}>
                            <td>
                              <div className="font-medium max-w-[260px] truncate" style={{ color: 'var(--ink)' }}>
                                {f.fileName}
                              </div>
                              <div className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
                                {f.folderName} · Msg #{f.telegramMessageId}
                              </div>
                            </td>
                            <td className="text-[12px]" style={{ color: 'var(--ink-2)' }}>
                              {f.category}
                            </td>
                            <td className="is-num font-mono-meta text-[12px]">
                              {formatBytes(f.sizeBytes)}
                            </td>
                            <td className="font-mono-meta text-[12px]" style={{ color: 'var(--ink-2)' }}>
                              {new Date(f.uploadedAt).toLocaleDateString()}
                            </td>
                            <td className="is-num">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setPreviewFile(f)}
                                  className="seg-btn"
                                  title="Preview file"
                                  aria-label={`Preview ${f.fileName}`}
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownload(f)}
                                  className="seg-btn"
                                  title="Download file"
                                  aria-label={`Download ${f.fileName}`}
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDetailFile(f)}
                                  className="seg-btn"
                                  title="View details"
                                  aria-label={`Details for ${f.fileName}`}
                                >
                                  <Info className="h-3.5 w-3.5" />
                                </button>
                                {confirmDeleteId === f.id ? (
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(f.id)}
                                    className="seg-btn"
                                    style={{ background: 'var(--vermilion)', color: 'var(--white)', borderColor: 'var(--vermilion)' }}
                                  >
                                    Confirm
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(f.id)}
                                    className="seg-btn"
                                    title="Delete file"
                                    aria-label={`Delete ${f.fileName}`}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {paginatedFiles.map((f) => (
                      <div
                        key={f.id}
                        className="border p-4 flex flex-col justify-between gap-4"
                        style={{ borderColor: 'var(--rule)', background: 'var(--paper-raised)' }}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2 font-mono-meta text-[11px]" style={{ color: 'var(--violet-ink)' }}>
                            <span>{f.category}</span>
                            <span className="tabular-nums">{formatBytes(f.sizeBytes)}</span>
                          </div>
                          <div className="flex items-start gap-2.5">
                            <FileText className="h-4 w-4 shrink-0 mt-1" style={{ color: 'var(--ink-2)' }} />
                            <div className="min-w-0">
                              <div className="text-[14px] font-semibold truncate" style={{ color: 'var(--ink)' }}>
                                {f.fileName}
                              </div>
                              <div className="font-mono-meta text-[11px] mt-0.5" style={{ color: 'var(--ink-3)' }}>
                                {f.folderName} · {new Date(f.uploadedAt).toLocaleDateString()}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--rule)' }}>
                          <div className="flex items-center gap-1.5">
                            <button type="button" onClick={() => setPreviewFile(f)} className="seg-btn" aria-label={`Preview ${f.fileName}`}>
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button type="button" onClick={() => handleDownload(f)} className="seg-btn" aria-label={`Download ${f.fileName}`}>
                              <Download className="h-3.5 w-3.5" />
                            </button>
                            <button type="button" onClick={() => setDetailFile(f)} className="seg-btn" aria-label={`Details for ${f.fileName}`}>
                              <Info className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDelete(f.id)}
                            className="seg-btn"
                            aria-label={`Delete ${f.fileName}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-2">
                    <span className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
                      Page {page} of {totalPages}
                    </span>
                    <div className="seg-group">
                      <button
                        type="button"
                        className="seg-btn"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        className="seg-btn"
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}

                {detailFile && (
                  <div className="border p-5" style={{ borderColor: 'var(--ink)', background: 'var(--paper-raised)' }}>
                    <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b" style={{ borderColor: 'var(--rule)' }}>
                      <div className="text-[15px] font-semibold" style={{ color: 'var(--ink)' }}>
                        Indexed File Metadata · {detailFile.fileName}
                      </div>
                      <button
                        type="button"
                        onClick={() => setDetailFile(null)}
                        className="bg-transparent border-0 p-1 cursor-pointer"
                        aria-label="Close metadata panel"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-[12px]">
                      <div>
                        <dt className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-3)' }}>Telegram File ID</dt>
                        <dd className="font-mono-meta mt-0.5 break-all" style={{ color: 'var(--ink)' }}>{detailFile.telegramFileId}</dd>
                      </div>
                      <div>
                        <dt className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-3)' }}>Message Reference</dt>
                        <dd className="font-mono-meta mt-0.5" style={{ color: 'var(--ink)' }}>#{detailFile.telegramMessageId} ({detailFile.telegramChannelRef})</dd>
                      </div>
                      <div>
                        <dt className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-3)' }}>SHA-256 Digest</dt>
                        <dd className="font-mono-meta mt-0.5 break-all" style={{ color: 'var(--ink)' }}>{detailFile.sha256}</dd>
                      </div>
                      <div>
                        <dt className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-3)' }}>MIME Type</dt>
                        <dd className="font-mono-meta mt-0.5" style={{ color: 'var(--ink)' }}>{detailFile.mimeType}</dd>
                      </div>
                      <div>
                        <dt className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-3)' }}>Storage Driver</dt>
                        <dd className="font-mono-meta mt-0.5" style={{ color: 'var(--violet-ink)' }}>{detailFile.storageMode}</dd>
                      </div>
                      <div>
                        <dt className="font-mono-meta text-[10px] uppercase" style={{ color: 'var(--ink-3)' }}>Uploaded At</dt>
                        <dd className="font-mono-meta mt-0.5" style={{ color: 'var(--ink)' }}>{new Date(detailFile.uploadedAt).toLocaleString()}</dd>
                      </div>
                    </dl>
                  </div>
                )}
              </div>
            )}

            {!loading && activeTab === 'upload' && (
              <div className="space-y-6">
                <div className="border p-6" style={{ borderColor: 'var(--ink)', background: 'var(--paper-raised)' }}>
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-5 border-b" style={{ borderColor: 'var(--rule)' }}>
                    <div>
                      <h2 className="text-[18px] font-semibold" style={{ color: 'var(--ink)' }}>
                        Multipart File Upload
                      </h2>
                      <p className="text-[13px]" style={{ color: 'var(--ink-2)' }}>
                        Select multiple files up to 25 MB each. Payloads route through{' '}
                        <code className="font-mono-meta text-[12px]">POST /api/files/upload</code>.
                      </p>
                    </div>

                    <label className="flex items-center gap-2 text-[13px]">
                      <span style={{ color: 'var(--ink-2)' }}>Target Folder:</span>
                      <select
                        value={targetFolderId}
                        onChange={(e) => setTargetFolderId(e.target.value)}
                        className="h-9 px-2.5 border text-[13px]"
                        style={{ borderColor: 'var(--ink)', background: 'var(--paper)', color: 'var(--ink)' }}
                      >
                        <option value="">Auto-assign by category</option>
                        {folders.map((fld) => (
                          <option key={fld.id} value={fld.id}>
                            {fld.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const dropped = Array.from(e.dataTransfer.files);
                      if (dropped.length > 0) {
                        setUploadQueue((prev) => [...prev, ...dropped]);
                      }
                    }}
                    className="border border-dashed p-10 text-center transition-colors"
                    style={{
                      borderColor: isDragging ? 'var(--band)' : 'var(--ink)',
                      background: isDragging ? 'var(--violet-100)' : 'var(--paper)',
                    }}
                  >
                    <Upload className="h-7 w-7 mx-auto mb-3" style={{ color: 'var(--violet-ink)' }} />
                    <div className="text-[15px] font-semibold mb-1" style={{ color: 'var(--ink)' }}>
                      Drag and drop files here
                    </div>
                    <p className="text-[13px] mb-4" style={{ color: 'var(--ink-2)' }}>
                      Images, PDFs, documents, archives, or source code files
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      className="sr-only"
                      onChange={(e) => {
                        const selected = e.target.files ? Array.from(e.target.files) : [];
                        if (selected.length > 0) {
                          setUploadQueue((prev) => [...prev, ...selected]);
                        }
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="folio-btn folio-btn--outline"
                    >
                      Browse Local Files
                    </button>
                  </div>

                  {uploadQueue.length > 0 && (
                    <div className="mt-5 border-t pt-4 space-y-3" style={{ borderColor: 'var(--rule)' }}>
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>
                          Staged Files ({uploadQueue.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => setUploadQueue([])}
                          className="text-[12px] underline bg-transparent border-0 p-0 cursor-pointer"
                          style={{ color: 'var(--ink-2)' }}
                        >
                          Clear queue
                        </button>
                      </div>

                      <div className="divide-y border" style={{ borderColor: 'var(--rule)', background: 'var(--paper)' }}>
                        {uploadQueue.map((qf, idx) => (
                          <div key={`${qf.name}-${idx}`} className="px-3 py-2 flex items-center justify-between gap-3 text-[13px]">
                            <div className="min-w-0">
                              <div className="font-medium truncate" style={{ color: 'var(--ink)' }}>{qf.name}</div>
                              <div className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
                                {qf.type || 'application/octet-stream'} · {formatBytes(qf.size)}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setUploadQueue((prev) => prev.filter((_, i) => i !== idx))}
                              className="bg-transparent border-0 p-1 cursor-pointer"
                              aria-label={`Remove ${qf.name} from queue`}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>

                      {uploading && (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between font-mono-meta text-[11px]">
                            <span>Uploading &amp; indexing metadata...</span>
                            <span className="tabular-nums">{uploadPct}%</span>
                          </div>
                          <div className="h-2.5 w-full border" style={{ borderColor: 'var(--ink)', background: 'var(--paper)' }}>
                            <div
                              className="h-full transition-all duration-150"
                              style={{ width: `${uploadPct}%`, background: 'var(--band)' }}
                            />
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() => handleUploadSubmit(uploadQueue)}
                        className="folio-btn folio-btn--primary"
                      >
                        {uploading ? `Uploading (${uploadPct}%)...` : `Upload ${uploadQueue.length} File${uploadQueue.length > 1 ? 's' : ''}`}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {!loading && activeTab === 'analytics' && stats && (
              <div className="space-y-8">
                <div className="border-b pb-4 flex flex-wrap items-center justify-between gap-3" style={{ borderColor: 'var(--ink)' }}>
                  <div>
                    <h2 className="text-[20px] font-semibold" style={{ color: 'var(--ink)' }}>
                      Workspace Storage Analytics
                    </h2>
                    <p className="text-[13px]" style={{ color: 'var(--ink-2)' }}>
                      Computed live from your authenticated backend file index.
                    </p>
                  </div>
                  <span className="font-mono-meta text-[11px] border px-2.5 py-1" style={{ borderColor: 'var(--ink)' }}>
                    Live Account Data
                  </span>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                  <div className="border p-5" style={{ borderColor: 'var(--rule)', background: 'var(--paper-raised)' }}>
                    <h3 className="text-[16px] font-semibold mb-3" style={{ color: 'var(--ink)' }}>
                      File Distribution by Type
                    </h3>
                    <StackedCategoryBarChart
                      data={stats.categoryBreakdown.map((c) => ({
                        category: c.category,
                        count: c.count,
                        sizeMB: Math.round((c.totalBytes / (1024 * 1024)) * 100) / 100,
                        sharePercent: c.sharePercent,
                      }))}
                      sourceLabel="Live SQLite / Server Index"
                    />
                  </div>

                  <div className="border p-5" style={{ borderColor: 'var(--rule)', background: 'var(--paper-raised)' }}>
                    <h3 className="text-[16px] font-semibold mb-3" style={{ color: 'var(--ink)' }}>
                      Upload &amp; Retrieval Activity (7 Days)
                    </h3>
                    <UploadActivityAreaChart
                      data={stats.uploadActivityByDate.map((d) => ({
                        label: d.date.slice(5),
                        uploads: d.uploads,
                        downloads: d.downloads,
                        volumeMB: d.totalMB,
                      }))}
                      sourceLabel="Live Server Activity Log"
                    />
                  </div>

                  <div className="border p-5" style={{ borderColor: 'var(--rule)', background: 'var(--paper-raised)' }}>
                    <h3 className="text-[16px] font-semibold mb-3" style={{ color: 'var(--ink)' }}>
                      Dominant Category Share
                    </h3>
                    <WaffleStorageUtilization
                      primaryLabel={topCategory.category}
                      percentValue={topCategory.sharePercent}
                      caption={`Share of total indexed files belonging to ${topCategory.category}.`}
                    />
                  </div>

                  <div className="border p-5" style={{ borderColor: 'var(--rule)', background: 'var(--paper-raised)' }}>
                    <h3 className="text-[16px] font-semibold mb-3" style={{ color: 'var(--ink)' }}>
                      Upload Size Distribution
                    </h3>
                    <SizeDistributionBars
                      buckets={stats.sizeDistribution.map((b) => ({
                        bucket: b.bucket,
                        count: b.count,
                        totalMB: Math.round((b.totalBytes / (1024 * 1024)) * 100) / 100,
                      }))}
                      sourceLabel="Live Server Size Tiers"
                    />
                  </div>
                </div>
              </div>
            )}

            {!loading && activeTab === 'profile' && (
              <div className="border p-6 space-y-6" style={{ borderColor: 'var(--ink)', background: 'var(--paper-raised)' }}>
                <div className="pb-4 border-b" style={{ borderColor: 'var(--rule)' }}>
                  <h2 className="text-[18px] font-semibold" style={{ color: 'var(--ink)' }}>
                    Account Information &amp; Settings
                  </h2>
                  <p className="text-[13px]" style={{ color: 'var(--ink-2)' }}>
                    Session identity and backend transport configuration.
                  </p>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-[14px]">
                  <div>
                    <dt className="font-mono-meta text-[11px] uppercase" style={{ color: 'var(--ink-3)' }}>Full Name</dt>
                    <dd className="font-medium mt-1" style={{ color: 'var(--ink)' }}>{user.fullName}</dd>
                  </div>
                  <div>
                    <dt className="font-mono-meta text-[11px] uppercase" style={{ color: 'var(--ink-3)' }}>Email Address</dt>
                    <dd className="font-medium mt-1" style={{ color: 'var(--ink)' }}>{user.email}</dd>
                  </div>
                  <div>
                    <dt className="font-mono-meta text-[11px] uppercase" style={{ color: 'var(--ink-3)' }}>Account Created</dt>
                    <dd className="font-mono-meta text-[13px] mt-1" style={{ color: 'var(--ink)' }}>
                      {new Date(user.createdAt).toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono-meta text-[11px] uppercase" style={{ color: 'var(--ink-3)' }}>Active Backend</dt>
                    <dd className="font-mono-meta text-[13px] mt-1" style={{ color: 'var(--violet-ink)' }}>
                      Live REST Backend (/api)
                    </dd>
                  </div>
                </dl>

                <div className="pt-4 border-t flex flex-wrap items-center gap-3" style={{ borderColor: 'var(--rule)' }}>
                  <button type="button" onClick={onOpenThemePanel} className="folio-btn folio-btn--outline">
                    Customize Theme Palette
                  </button>
                  <button type="button" onClick={onLogout} className="folio-btn folio-btn--ink">
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out of Session</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
        onDownload={handleDownload}
      />
    </div>
  );
};
