import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import type {
  ActivityEvent,
  AuthUser,
  DashboardStatsResponse,
  FileCategory,
  StorageFolder,
  StoredFileRecord,
} from './src/types/storage.ts';

interface UserRecord {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
  role: 'user';
}

interface InternalFileRecord extends StoredFileRecord {
  diskObjectKey: string | null;
}

interface DatabaseState {
  users: UserRecord[];
  folders: StorageFolder[];
  files: InternalFileRecord[];
  activities: ActivityEvent[];
  nextMessageSeq: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: AuthUser;
  authTokenJti?: string;
}

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
const TELEGRAM_STORAGE_CHAT_ID = process.env.TELEGRAM_STORAGE_CHAT_ID?.trim() || '';

const STORAGE_ROOT = path.resolve(process.cwd(), 'server-storage');
const OBJECTS_DIR = path.resolve(STORAGE_ROOT, 'objects');
const DB_FILE = path.resolve(STORAGE_ROOT, 'metadata.json');

fs.mkdirSync(OBJECTS_DIR, { recursive: true });

const revokedTokenJtis = new Set<string>();

function loadDb(): DatabaseState {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<DatabaseState>;
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        folders: Array.isArray(parsed.folders) ? parsed.folders : [],
        files: Array.isArray(parsed.files) ? parsed.files : [],
        activities: Array.isArray(parsed.activities) ? parsed.activities : [],
        nextMessageSeq: typeof parsed.nextMessageSeq === 'number' ? parsed.nextMessageSeq : 1040,
      };
    }
  } catch {
    return {
      users: [],
      folders: [],
      files: [],
      activities: [],
      nextMessageSeq: 1040,
    };
  }
  return {
    users: [],
    folders: [],
    files: [],
    activities: [],
    nextMessageSeq: 1040,
  };
}

function saveDb(state: DatabaseState): void {
  const tmpFile = `${DB_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

let db: DatabaseState = loadDb();

function hashPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function verifyPassword(password: string, saltHex: string, expectedHashHex: string): boolean {
  const actual = Buffer.from(hashPassword(password, saltHex), 'hex');
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf-8');
}

function issueToken(userId: string): string {
  const payload = {
    sub: userId,
    jti: crypto.randomUUID(),
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest();
  return `${encodedPayload}.${base64UrlEncode(sig)}`;
}

function verifyToken(token: string): { sub: string; jti: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, encodedSig] = parts;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', SESSION_SECRET).update(encodedPayload).digest()
  );
  const sigBuf = Buffer.from(encodedSig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(base64UrlDecode(encodedPayload)) as {
      sub?: string;
      jti?: string;
      exp?: number;
    };
    if (!parsed.sub || !parsed.jti || typeof parsed.exp !== 'number') return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (revokedTokenJtis.has(parsed.jti)) return null;
    return { sub: parsed.sub, jti: parsed.jti };
  } catch {
    return null;
  }
}

function toPublicUser(u: UserRecord): AuthUser {
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    createdAt: u.createdAt,
    role: u.role,
  };
}

function toPublicFile(f: InternalFileRecord): StoredFileRecord {
  const { diskObjectKey: _ignored, ...rest } = f;
  return rest;
}

function sanitizeFileName(raw: string): string {
  const base = path.basename(raw).replace(/[\r\n\0<>:"/\\|?*]+/g, '_').trim();
  return base.slice(0, 180) || 'untitled-file';
}

function classifyMimeCategory(mimeType: string, fileName: string): FileCategory {
  const ext = path.extname(fileName).toLowerCase();
  if (mimeType.startsWith('image/') || ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'].includes(ext)) {
    return 'Images';
  }
  if (
    mimeType === 'application/pdf' ||
    mimeType.includes('word') ||
    mimeType.includes('document') ||
    ['.pdf', '.doc', '.docx', '.txt', '.md', '.rtf'].includes(ext)
  ) {
    return 'Documents';
  }
  if (
    mimeType.includes('zip') ||
    mimeType.includes('tar') ||
    mimeType.includes('gzip') ||
    ['.zip', '.tar', '.gz', '.7z', '.rar'].includes(ext)
  ) {
    return 'Archives';
  }
  if (
    mimeType.includes('json') ||
    mimeType.includes('javascript') ||
    mimeType.includes('typescript') ||
    mimeType.includes('csv') ||
    mimeType.startsWith('text/') ||
    ['.py', '.ts', '.tsx', '.js', '.json', '.csv', '.sql', '.yaml', '.yml', '.html', '.css'].includes(ext)
  ) {
    return 'Code & Data';
  }
  if (mimeType.startsWith('video/') || mimeType.startsWith('audio/') || ['.mp4', '.mp3', '.wav', '.webm'].includes(ext)) {
    return 'Media';
  }
  return 'Other';
}

function resolveConfinedObjectPath(objectKey: string): string {
  if (!/^[a-zA-Z0-9_-]+(\.[a-zA-Z0-9]+)?$/.test(objectKey)) {
    throw new Error('Invalid object key');
  }
  const resolved = path.resolve(OBJECTS_DIR, objectKey);
  if (!resolved.startsWith(OBJECTS_DIR + path.sep)) {
    throw new Error('Path escapes object storage root');
  }
  return resolved;
}

function recordActivity(
  userId: string,
  action: ActivityEvent['action'],
  targetName: string,
  detail: string
): void {
  db.activities.unshift({
    id: crypto.randomUUID(),
    userId,
    action,
    targetName,
    detail,
    timestamp: new Date().toISOString(),
  });
  if (db.activities.length > 500) {
    db.activities = db.activities.slice(0, 500);
  }
}

async function relayToTelegramIfConfigured(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<{
  storageMode: 'telegram-bot-api' | 'local-relay';
  telegramFileId: string;
  telegramMessageId: number;
  telegramChannelRef: string;
} | null> {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_STORAGE_CHAT_ID) {
    return null;
  }
  const form = new FormData();
  form.append('chat_id', TELEGRAM_STORAGE_CHAT_ID);
  const blob = new Blob([new Uint8Array(buffer)], { type: mimeType || 'application/octet-stream' });
  form.append('document', blob, fileName);

  const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendDocument`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    throw new Error(`Telegram Bot API relay returned ${res.status}`);
  }
  const json = (await res.json()) as {
    ok?: boolean;
    result?: {
      message_id?: number;
      document?: { file_id?: string };
    };
  };
  if (!json.ok || !json.result?.document?.file_id || typeof json.result.message_id !== 'number') {
    throw new Error('Unexpected response from Telegram Bot API');
  }
  return {
    storageMode: 'telegram-bot-api',
    telegramFileId: json.result.document.file_id,
    telegramMessageId: json.result.message_id,
    telegramChannelRef: `channel:${TELEGRAM_STORAGE_CHAT_ID.slice(0, 6)}***`,
  };
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const decoded = verifyToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Invalid or expired session token' });
    return;
  }
  const user = db.users.find((u) => u.id === decoded.sub);
  if (!user) {
    res.status(401).json({ error: 'User account not found' });
    return;
  }
  req.authUser = toPublicUser(user);
  req.authTokenJti = decoded.jti;
  next();
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024,
    files: 10,
  },
});

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    telegramConfigured: Boolean(TELEGRAM_BOT_TOKEN && TELEGRAM_STORAGE_CHAT_ID),
    architecture: 'Express REST API adapter (Flask + SQLite compatible contract)',
  });
});

app.post('/api/auth/register', (req: Request, res: Response) => {
  const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (fullName.length < 2 || fullName.length > 80) {
    res.status(400).json({ error: 'Full name must be between 2 and 80 characters.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }
  if (db.users.some((u) => u.email === email)) {
    res.status(409).json({ error: 'An account with this email address already exists.' });
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const user: UserRecord = {
    id: crypto.randomUUID(),
    fullName,
    email,
    passwordSalt: salt,
    passwordHash: hashPassword(password, salt),
    createdAt: new Date().toISOString(),
    role: 'user',
  };

  const defaultFolders: StorageFolder[] = ['Documents', 'Images', 'Archives', 'Code & Data'].map(
    (name) => ({
      id: crypto.randomUUID(),
      userId: user.id,
      name,
      parentId: null,
      createdAt: user.createdAt,
    })
  );

  db.users.push(user);
  db.folders.push(...defaultFolders);
  recordActivity(user.id, 'register', user.email, 'Account registered and default folders initialized');
  saveDb(db);

  const token = issueToken(user.id);
  res.status(201).json({
    token,
    user: toPublicUser(user),
  });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const user = db.users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  recordActivity(user.id, 'login', user.email, 'Authenticated session started');
  saveDb(db);

  const token = issueToken(user.id);
  res.json({
    token,
    user: toPublicUser(user),
  });
});

app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  if (req.authTokenJti) {
    revokedTokenJtis.add(req.authTokenJti);
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.authUser });
});

app.get('/api/folders', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userFolders = db.folders.filter((f) => f.userId === req.authUser!.id);
  res.json({ folders: userFolders });
});

app.post('/api/folders', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (name.length < 1 || name.length > 48) {
    res.status(400).json({ error: 'Folder name must be between 1 and 48 characters.' });
    return;
  }
  const exists = db.folders.some(
    (f) => f.userId === req.authUser!.id && f.name.toLowerCase() === name.toLowerCase()
  );
  if (exists) {
    res.status(409).json({ error: 'A folder with that name already exists.' });
    return;
  }
  const folder: StorageFolder = {
    id: crypto.randomUUID(),
    userId: req.authUser!.id,
    name,
    parentId: null,
    createdAt: new Date().toISOString(),
  };
  db.folders.push(folder);
  recordActivity(req.authUser!.id, 'folder_created', name, 'Logical folder created');
  saveDb(db);
  res.status(201).json({ folder });
});

app.post(
  '/api/files/upload',
  requireAuth,
  upload.array('files', 10),
  async (req: AuthenticatedRequest, res: Response) => {
    const uploadedList = req.files as Express.Multer.File[] | undefined;
    if (!uploadedList || uploadedList.length === 0) {
      res.status(400).json({ error: 'No files provided in multipart upload.' });
      return;
    }

    const folderIdRaw = typeof req.body?.folderId === 'string' ? req.body.folderId.trim() : '';
    const folder = folderIdRaw
      ? db.folders.find((f) => f.id === folderIdRaw && f.userId === req.authUser!.id) || null
      : null;

    const created: StoredFileRecord[] = [];

    for (const file of uploadedList) {
      const safeName = sanitizeFileName(file.originalname);
      const mimeType = file.mimetype || 'application/octet-stream';
      const category = classifyMimeCategory(mimeType, safeName);
      const sha256 = crypto.createHash('sha256').update(file.buffer).digest('hex');

      let relayInfo: {
        storageMode: 'telegram-bot-api' | 'local-relay';
        telegramFileId: string;
        telegramMessageId: number;
        telegramChannelRef: string;
      } | null = null;

      try {
        relayInfo = await relayToTelegramIfConfigured(file.buffer, safeName, mimeType);
      } catch (err) {
        res.status(502).json({
          error: err instanceof Error ? err.message : 'Telegram Bot API relay failed.',
        });
        return;
      }

      let diskObjectKey: string | null = null;
      if (!relayInfo) {
        diskObjectKey = `${crypto.randomUUID()}.bin`;
        const targetPath = resolveConfinedObjectPath(diskObjectKey);
        fs.writeFileSync(targetPath, file.buffer);
        db.nextMessageSeq += 1;
        relayInfo = {
          storageMode: 'local-relay',
          telegramFileId: `BQACAgIAAxkBAAI${crypto.randomBytes(8).toString('hex')}`,
          telegramMessageId: db.nextMessageSeq,
          telegramChannelRef: 'private-relay-vault',
        };
      }

      const record: InternalFileRecord = {
        id: crypto.randomUUID(),
        userId: req.authUser!.id,
        folderId: folder ? folder.id : null,
        folderName: folder ? folder.name : category,
        fileName: safeName,
        mimeType,
        category,
        sizeBytes: file.size,
        sha256,
        telegramFileId: relayInfo.telegramFileId,
        telegramMessageId: relayInfo.telegramMessageId,
        telegramChannelRef: relayInfo.telegramChannelRef,
        storageMode: relayInfo.storageMode,
        uploadedAt: new Date().toISOString(),
        diskObjectKey,
      };

      db.files.unshift(record);
      recordActivity(
        req.authUser!.id,
        'upload',
        safeName,
        `${(file.size / 1024).toFixed(1)} KB indexed (#${relayInfo.telegramMessageId})`
      );
      created.push(toPublicFile(record));
    }

    saveDb(db);
    res.status(201).json({ files: created });
  }
);

app.get('/api/files', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userFiles = db.files
    .filter((f) => f.userId === req.authUser!.id)
    .map(toPublicFile);
  res.json({ files: userFiles });
});

app.get('/api/files/:id/download', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const file = db.files.find((f) => f.id === req.params.id);
  if (!file) {
    res.status(404).json({ error: 'File not found.' });
    return;
  }
  if (file.userId !== req.authUser!.id) {
    res.status(403).json({ error: 'Access denied: file belongs to another user.' });
    return;
  }

  const inline = req.query.inline === '1';
  const disposition = inline ? 'inline' : 'attachment';
  const asciiName = file.fileName.replace(/[^\x20-\x7E]/g, '_').replace(/"/g, "'");

  if (file.storageMode === 'telegram-bot-api' && TELEGRAM_BOT_TOKEN) {
    try {
      const metaRes = await fetch(
        `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getFile?file_id=${encodeURIComponent(
          file.telegramFileId
        )}`
      );
      const metaJson = (await metaRes.json()) as {
        ok?: boolean;
        result?: { file_path?: string };
      };
      if (!metaJson.ok || !metaJson.result?.file_path) {
        res.status(502).json({ error: 'Unable to locate file on Telegram storage.' });
        return;
      }
      const tgFileRes = await fetch(
        `https://api.telegram.org/file/bot${TELEGRAM_BOT_TOKEN}/${metaJson.result.file_path}`
      );
      if (!tgFileRes.ok) {
        res.status(502).json({ error: 'Failed to stream file bytes from Telegram.' });
        return;
      }
      const arrBuf = await tgFileRes.arrayBuffer();
      recordActivity(req.authUser!.id, 'download', file.fileName, 'Retrieved via Telegram Bot API');
      saveDb(db);
      res.setHeader('Content-Type', file.mimeType || 'application/octet-stream');
      res.setHeader('Content-Disposition', `${disposition}; filename="${asciiName}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(Buffer.from(arrBuf));
      return;
    } catch {
      res.status(502).json({ error: 'Error retrieving file from Telegram Bot API.' });
      return;
    }
  }

  if (!file.diskObjectKey) {
    res.status(404).json({ error: 'File payload not found on server.' });
    return;
  }

  let objectPath: string;
  try {
    objectPath = resolveConfinedObjectPath(file.diskObjectKey);
  } catch {
    res.status(400).json({ error: 'Invalid file object reference.' });
    return;
  }

  if (!fs.existsSync(objectPath)) {
    res.status(404).json({ error: 'Stored object bytes missing.' });
    return;
  }

  if (!inline) {
    recordActivity(req.authUser!.id, 'download', file.fileName, 'Authenticated download stream');
    saveDb(db);
  }

  res.setHeader('Content-Type', file.mimeType || 'application/octet-stream');
  res.setHeader('Content-Disposition', `${disposition}; filename="${asciiName}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(objectPath);
});

app.delete('/api/files/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const idx = db.files.findIndex((f) => f.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'File not found.' });
    return;
  }
  const target = db.files[idx];
  if (target.userId !== req.authUser!.id) {
    res.status(403).json({ error: 'Access denied: cannot delete another user file.' });
    return;
  }

  if (target.diskObjectKey) {
    try {
      const objectPath = resolveConfinedObjectPath(target.diskObjectKey);
      if (fs.existsSync(objectPath)) {
        fs.unlinkSync(objectPath);
      }
    } catch {
      res.status(200);
    }
  }

  db.files.splice(idx, 1);
  recordActivity(req.authUser!.id, 'delete', target.fileName, 'Metadata record removed from index');
  saveDb(db);
  res.json({ ok: true, id: target.id });
});

app.get('/api/dashboard/stats', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userFiles = db.files.filter((f) => f.userId === req.authUser!.id);
  const userFolders = db.folders.filter((f) => f.userId === req.authUser!.id);
  const userActivities = db.activities
    .filter((a) => a.userId === req.authUser!.id)
    .slice(0, 14);

  const totalFiles = userFiles.length;
  const totalBytes = userFiles.reduce((acc, f) => acc + f.sizeBytes, 0);

  const categories: FileCategory[] = ['Documents', 'Images', 'Archives', 'Code & Data', 'Media', 'Other'];
  const categoryBreakdown = categories.map((category) => {
    const matching = userFiles.filter((f) => f.category === category);
    const catBytes = matching.reduce((acc, f) => acc + f.sizeBytes, 0);
    return {
      category,
      count: matching.length,
      totalBytes: catBytes,
      sharePercent: totalFiles > 0 ? Math.round((matching.length / totalFiles) * 1000) / 10 : 0,
    };
  });

  const days: Array<{ date: string; uploads: number; downloads: number; totalMB: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const dayFiles = userFiles.filter((f) => f.uploadedAt.slice(0, 10) === iso);
    const dayDownloads = db.activities.filter(
      (a) => a.userId === req.authUser!.id && a.action === 'download' && a.timestamp.slice(0, 10) === iso
    ).length;
    const dayBytes = dayFiles.reduce((acc, f) => acc + f.sizeBytes, 0);
    days.push({
      date: iso,
      uploads: dayFiles.length,
      downloads: dayDownloads,
      totalMB: Math.round((dayBytes / (1024 * 1024)) * 100) / 100,
    });
  }

  const sizeBuckets = [
    { bucket: '< 100 KB', minBytes: 0, maxBytes: 100 * 1024 },
    { bucket: '100 KB – 1 MB', minBytes: 100 * 1024, maxBytes: 1024 * 1024 },
    { bucket: '1 MB – 10 MB', minBytes: 1024 * 1024, maxBytes: 10 * 1024 * 1024 },
    { bucket: '> 10 MB', minBytes: 10 * 1024 * 1024, maxBytes: null },
  ];

  const sizeDistribution = sizeBuckets.map((b) => {
    const matching = userFiles.filter(
      (f) => f.sizeBytes >= b.minBytes && (b.maxBytes === null || f.sizeBytes < b.maxBytes)
    );
    return {
      bucket: b.bucket,
      minBytes: b.minBytes,
      maxBytes: b.maxBytes,
      count: matching.length,
      totalBytes: matching.reduce((acc, f) => acc + f.sizeBytes, 0),
    };
  });

  const payload: DashboardStatsResponse = {
    mode: 'live-server',
    totalFiles,
    totalBytes,
    folderCount: userFolders.length,
    categoryBreakdown,
    uploadActivityByDate: days,
    sizeDistribution,
    recentFiles: userFiles.slice(0, 6).map(toPublicFile),
    recentActivity: userActivities,
  };

  res.json(payload);
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err && typeof err === 'object' && 'code' in err) {
    const code = (err as { code?: string }).code;
    if (code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: 'File exceeds the 25 MB single-file upload limit.' });
      return;
    }
    if (code === 'LIMIT_FILE_COUNT') {
      res.status(400).json({ error: 'Maximum of 10 files per batch upload.' });
      return;
    }
  }
  res.status(500).json({ error: 'Internal server error.' });
});

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
