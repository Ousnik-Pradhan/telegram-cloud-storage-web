export type FileCategory = 'Documents' | 'Images' | 'Archives' | 'Code & Data' | 'Media' | 'Other';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
  role: 'user';
}

export interface StorageFolder {
  id: string;
  userId: string;
  name: string;
  parentId: string | null;
  createdAt: string;
}

export interface StoredFileRecord {
  id: string;
  userId: string;
  folderId: string | null;
  folderName: string;
  fileName: string;
  mimeType: string;
  category: FileCategory;
  sizeBytes: number;
  sha256: string;
  telegramFileId: string;
  telegramMessageId: number;
  telegramChannelRef: string;
  storageMode: 'telegram-bot-api' | 'local-relay';
  uploadedAt: string;
}

export interface ActivityEvent {
  id: string;
  userId: string;
  action: 'upload' | 'download' | 'delete' | 'folder_created' | 'login' | 'register';
  targetName: string;
  detail: string;
  timestamp: string;
}

export interface DashboardStatsResponse {
  mode: 'live-server';
  totalFiles: number;
  totalBytes: number;
  folderCount: number;
  categoryBreakdown: Array<{
    category: FileCategory;
    count: number;
    totalBytes: number;
    sharePercent: number;
  }>;
  uploadActivityByDate: Array<{
    date: string;
    uploads: number;
    downloads: number;
    totalMB: number;
  }>;
  sizeDistribution: Array<{
    bucket: string;
    minBytes: number;
    maxBytes: number | null;
    count: number;
    totalBytes: number;
  }>;
  recentFiles: StoredFileRecord[];
  recentActivity: ActivityEvent[];
}

export interface AuthSessionResponse {
  token: string;
  user: AuthUser;
}

export interface ApiErrorPayload {
  error: string;
  code?: string;
}
