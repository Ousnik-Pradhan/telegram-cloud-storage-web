import type {
  AuthSessionResponse,
  AuthUser,
  DashboardStatsResponse,
  StorageFolder,
  StoredFileRecord,
} from '../types/storage';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '';

let memoryToken: string | null = null;

export function hasActiveToken(): boolean {
  return Boolean(memoryToken);
}

export function clearMemorySession(): void {
  memoryToken = null;
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errJson = (await res.json()) as { error?: string };
      if (errJson.error) message = errJson.error;
    } catch {
      return Promise.reject(new Error(message));
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export const apiClient = {
  async checkHealth(): Promise<{ status: string; telegramConfigured: boolean; architecture: string }> {
    return apiFetch('/api/health');
  },

  async register(fullName: string, email: string, password: string): Promise<AuthSessionResponse> {
    const data = await apiFetch<AuthSessionResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password }),
    });
    memoryToken = data.token;
    return data;
  },

  async login(email: string, password: string): Promise<AuthSessionResponse> {
    const data = await apiFetch<AuthSessionResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    memoryToken = data.token;
    return data;
  },

  async logout(): Promise<void> {
    if (memoryToken) {
      try {
        await apiFetch('/api/auth/logout', { method: 'POST' });
      } catch {
        memoryToken = null;
        return;
      }
    }
    memoryToken = null;
  },

  async getMe(): Promise<AuthUser> {
    const res = await apiFetch<{ user: AuthUser }>('/api/auth/me');
    return res.user;
  },

  async getFolders(): Promise<StorageFolder[]> {
    const res = await apiFetch<{ folders: StorageFolder[] }>('/api/folders');
    return res.folders;
  },

  async createFolder(name: string): Promise<StorageFolder> {
    const res = await apiFetch<{ folder: StorageFolder }>('/api/folders', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
    return res.folder;
  },

  async getFiles(): Promise<StoredFileRecord[]> {
    const res = await apiFetch<{ files: StoredFileRecord[] }>('/api/files');
    return res.files;
  },

  uploadFiles(
    files: File[],
    folderId: string | null,
    onProgress?: (pct: number) => void
  ): Promise<StoredFileRecord[]> {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      if (folderId) {
        formData.append('folderId', folderId);
      }
      for (const file of files) {
        formData.append('files', file);
      }

      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE}/api/files/upload`);
      if (memoryToken) {
        xhr.setRequestHeader('Authorization', `Bearer ${memoryToken}`);
      }

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          const pct = Math.round((event.loaded / event.total) * 100);
          onProgress(pct);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const parsed = JSON.parse(xhr.responseText) as { files: StoredFileRecord[] };
            resolve(parsed.files);
          } catch {
            reject(new Error('Invalid JSON response from upload endpoint.'));
          }
        } else {
          try {
            const err = JSON.parse(xhr.responseText) as { error?: string };
            reject(new Error(err.error || `Upload failed (${xhr.status})`));
          } catch {
            reject(new Error(`Upload failed (${xhr.status})`));
          }
        }
      };

      xhr.onerror = () => {
        reject(new Error('Network error while uploading files.'));
      };

      xhr.send(formData);
    });
  },

  async fetchFileBlob(
    file: StoredFileRecord,
    inline = false
  ): Promise<{ blob: Blob; fileName: string; mimeType: string }> {
    const headers = new Headers();
    if (memoryToken) {
      headers.set('Authorization', `Bearer ${memoryToken}`);
    }
    const res = await fetch(
      `${API_BASE}/api/files/${encodeURIComponent(file.id)}/download${inline ? '?inline=1' : ''}`,
      { headers }
    );
    if (!res.ok) {
      let msg = `Download failed (${res.status})`;
      try {
        const j = (await res.json()) as { error?: string };
        if (j.error) msg = j.error;
      } catch {
        throw new Error(msg);
      }
      throw new Error(msg);
    }
    const blob = await res.blob();
    return {
      blob,
      fileName: file.fileName,
      mimeType: file.mimeType,
    };
  },

  async deleteFile(fileId: string): Promise<void> {
    await apiFetch(`/api/files/${encodeURIComponent(fileId)}`, {
      method: 'DELETE',
    });
  },

  async getDashboardStats(): Promise<DashboardStatsResponse> {
    return apiFetch<DashboardStatsResponse>('/api/dashboard/stats');
  },
};
