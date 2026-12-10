export type ThemeId =
  | 'lavender-press'
  | 'newsprint'
  | 'night-edition'
  | 'gazette-mono'
  | 'swiss-poster'
  | 'forest-ochre'
  | 'riso-pastel';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  description: string;
  bandHex: string;
  isDark?: boolean;
}

export const FOLIO_THEMES: ThemeMeta[] = [
  {
    id: 'lavender-press',
    name: 'Lavender Press',
    description: 'Default editorial canvas with electric purple navigation band and high-contrast ink.',
    bandHex: '#6C50F6',
  },
  {
    id: 'newsprint',
    name: 'Newsprint',
    description: 'Warm archival paper with Prussian blue and vermilion data series.',
    bandHex: '#1A1714',
  },
  {
    id: 'night-edition',
    name: 'Night Edition',
    description: 'Low-glare dark obsidian surface paired with amber editorial header.',
    bandHex: '#F2B84B',
    isDark: true,
  },
  {
    id: 'gazette-mono',
    name: 'Gazette Mono',
    description: 'Pure monochrome broadsheet with tonal grayscale data steps.',
    bandHex: '#0A0A0A',
  },
  {
    id: 'swiss-poster',
    name: 'Swiss Poster',
    description: 'Off-white grid canvas with primary vermilion red and cobalt blue.',
    bandHex: '#D7141A',
  },
  {
    id: 'forest-ochre',
    name: 'Forest & Ochre',
    description: 'Botanical deep green header with warm mineral paper surface.',
    bandHex: '#24432E',
  },
  {
    id: 'riso-pastel',
    name: 'Riso Pastel',
    description: 'Printmaking cream sheet with magenta band and cyan-teal ink.',
    bandHex: '#D6246E',
  },
];

export interface LandingSectionMeta {
  id: string;
  num: string;
  folio: string;
  title: string;
}

export const LANDING_SECTIONS: LandingSectionMeta[] = [
  { id: 'overview', num: '01', folio: '001', title: 'Overview' },
  { id: 'architecture', num: '02', folio: '002', title: 'Architecture' },
  { id: 'uploads', num: '03', folio: '003', title: 'File Uploads' },
  { id: 'retrieval', num: '04', folio: '004', title: 'File Retrieval' },
  { id: 'stack', num: '05', folio: '005', title: 'Tech Stack' },
  { id: 'security', num: '06', folio: '006', title: 'Security' },
  { id: 'analytics', num: '07', folio: '007', title: 'Sample Analytics' },
  { id: 'documentation', num: '08', folio: '008', title: 'API & Open Source' },
];

export interface ArchitectureNode {
  id: string;
  step: string;
  label: string;
  layer: 'Client' | 'Backend' | 'Storage' | 'Metadata';
  role: string;
  responsibilities: string[];
  trustBoundary: string;
}

export const ARCHITECTURE_NODES: ArchitectureNode[] = [
  {
    id: 'user',
    step: '01',
    label: 'User',
    layer: 'Client',
    role: 'Authenticated file owner interacting via browser.',
    responsibilities: [
      'Selects files or initiates downloads from personal dashboard.',
      'Authenticates using email and password credentials.',
      'Never receives or handles Telegram Bot API secrets.',
    ],
    trustBoundary: 'Untrusted client zone — all inputs validated server-side.',
  },
  {
    id: 'web-app',
    step: '02',
    label: 'Web Application',
    layer: 'Client',
    role: 'React + TypeScript SPA interface communicating strictly over REST.',
    responsibilities: [
      'Sends multipart/form-data payloads to Flask REST endpoints.',
      'Holds session Bearer token in memory and attaches Authorization headers.',
      'Renders file previews, folder hierarchy, and SVG analytics.',
    ],
    trustBoundary: 'Communicates exclusively with /api/* backend endpoints.',
  },
  {
    id: 'flask-api',
    step: '03',
    label: 'Flask Backend / REST API',
    layer: 'Backend',
    role: 'Python REST controller enforcing auth, validation, and orchestration.',
    responsibilities: [
      'Verifies user session and checks resource ownership on every route.',
      'Validates file sizes, sanitized filenames, and MIME headers.',
      'Holds TELEGRAM_BOT_TOKEN strictly in server environment variables.',
    ],
    trustBoundary: 'Server-side security boundary bridging client and storage.',
  },
  {
    id: 'telegram-api',
    step: '04',
    label: 'Telegram Bot API',
    layer: 'Storage',
    role: 'HTTPS transport gateway relaying binary file payloads.',
    responsibilities: [
      'Receives sendDocument requests authenticated with server Bot Token.',
      'Returns immutable file_id and message_id pointers upon receipt.',
      'Resolves temporary download paths via getFile on backend requests.',
    ],
    trustBoundary: 'Accessed only by backend server over TLS.',
  },
  {
    id: 'telegram-channel',
    step: '05',
    label: 'Private Telegram Storage Channel',
    layer: 'Storage',
    role: 'Underlying binary object storage container.',
    responsibilities: [
      'Holds actual file bytes inside an isolated private channel.',
      'Bot operates as channel administrator; no public invite links exist.',
      'Separates raw binary persistence from relational user records.',
    ],
    trustBoundary: 'Private channel inaccessible directly to end users.',
  },
  {
    id: 'sqlite-db',
    step: '06',
    label: 'SQLite Metadata Database',
    layer: 'Metadata',
    role: 'Relational index mapping users to Telegram file references.',
    responsibilities: [
      'Stores user accounts, salted password hashes, and logical folders.',
      'Records file_name, telegram_file_id, message_id, size_bytes, and uploaded_at.',
      'Enforces foreign-key ownership (user_id) before any retrieval.',
    ],
    trustBoundary: 'Local transactional database file managed exclusively by Flask.',
  },
];

export const SQLITE_SCHEMA_FIELDS = [
  { table: 'users', column: 'id', type: 'TEXT PRIMARY KEY', purpose: 'Unique immutable user identifier (UUID)' },
  { table: 'users', column: 'email', type: 'TEXT UNIQUE', purpose: 'Normalized lowercase account login identifier' },
  { table: 'users', column: 'password_hash', type: 'TEXT NOT NULL', purpose: 'Salted scrypt/bcrypt digest (never plaintext)' },
  { table: 'files', column: 'file_name', type: 'TEXT NOT NULL', purpose: 'Sanitized display filename shown in library' },
  { table: 'files', column: 'telegram_file_id', type: 'TEXT NOT NULL', purpose: 'Opaque Bot API file pointer for retrieval' },
  { table: 'files', column: 'telegram_message_id', type: 'INTEGER NOT NULL', purpose: 'Channel message reference ID for auditing' },
  { table: 'files', column: 'file_size', type: 'INTEGER NOT NULL', purpose: 'Exact payload size in bytes' },
  { table: 'files', column: 'uploaded_at', type: 'TEXT NOT NULL', purpose: 'ISO-8601 UTC creation timestamp' },
  { table: 'files', column: 'user_id', type: 'TEXT NOT NULL', purpose: 'Foreign key enforcing per-user ownership' },
];

export interface PipelineStep {
  step: number;
  title: string;
  actor: 'Client' | 'Flask API' | 'Telegram' | 'SQLite';
  summary: string;
  payloadPreview: string;
}

export const UPLOAD_PIPELINE_STEPS: PipelineStep[] = [
  {
    step: 1,
    title: 'User selects a file',
    actor: 'Client',
    summary: 'User drops one or more files into the dashboard upload dropzone and selects a target folder.',
    payloadPreview: 'File { name: "design-spec.pdf", size: 1843200, type: "application/pdf" }',
  },
  {
    step: 2,
    title: 'Frontend sends file to backend',
    actor: 'Client',
    summary: 'Browser transmits multipart/form-data to POST /api/files/upload with an Authorization Bearer header.',
    payloadPreview: 'POST /api/files/upload · Content-Type: multipart/form-data',
  },
  {
    step: 3,
    title: 'Backend validates & authenticates',
    actor: 'Flask API',
    summary: 'Flask verifies the session token, sanitizes the filename, and checks file size and folder ownership.',
    payloadPreview: 'verify_session(token) -> user_id="usr_8f1a" · sanitize_filename()',
  },
  {
    step: 4,
    title: 'Backend communicates with Telegram',
    actor: 'Flask API',
    summary: 'Flask posts the binary stream to Telegram Bot API sendDocument using its private server-side token.',
    payloadPreview: 'POST https://api.telegram.org/bot<SERVER_TOKEN>/sendDocument',
  },
  {
    step: 5,
    title: 'Telegram stores file in channel',
    actor: 'Telegram',
    summary: 'Telegram persists the binary document in the private storage channel and returns file_id and message_id.',
    payloadPreview: '{ ok: true, result: { message_id: 1084, document: { file_id: "BQAC..." } } }',
  },
  {
    step: 6,
    title: 'Backend saves metadata in SQLite',
    actor: 'SQLite',
    summary: 'Flask inserts file name, size, ownership user_id, timestamp, and Telegram IDs into SQLite.',
    payloadPreview: 'INSERT INTO files (id, user_id, file_name, telegram_file_id, ...) VALUES (...)',
  },
  {
    step: 7,
    title: 'File appears in personal dashboard',
    actor: 'Client',
    summary: 'Backend responds with HTTP 201 Created and the indexed file immediately renders in the user library.',
    payloadPreview: '201 Created · { files: [{ id, fileName, category, sizeBytes, uploadedAt }] }',
  },
];

export const RETRIEVAL_PIPELINE_STEPS: PipelineStep[] = [
  {
    step: 1,
    title: 'User selects a file',
    actor: 'Client',
    summary: 'User clicks Download or Preview on a file row in their authenticated library.',
    payloadPreview: 'GET /api/files/:id/download · Authorization: Bearer <token>',
  },
  {
    step: 2,
    title: 'Backend verifies ownership & permissions',
    actor: 'Flask API',
    summary: 'Flask queries SQLite for the file ID and asserts file.user_id === current_user.id before proceeding.',
    payloadPreview: 'SELECT * FROM files WHERE id = ? AND user_id = ? -> 200 OK | 403 Forbidden',
  },
  {
    step: 3,
    title: 'Backend retrieves Telegram file',
    actor: 'Telegram',
    summary: 'Server resolves file_path via Telegram getFile using its private Bot Token and fetches the stream.',
    payloadPreview: 'GET /bot<SERVER_TOKEN>/getFile?file_id=BQAC... -> file_path',
  },
  {
    step: 4,
    title: 'File delivered to user',
    actor: 'Client',
    summary: 'Backend streams bytes to the browser with Content-Disposition and X-Content-Type-Options: nosniff.',
    payloadPreview: '200 OK · Content-Disposition: attachment; filename="design-spec.pdf"',
  },
];

export interface TechStackItem {
  id: string;
  name: string;
  layer: 'Backend' | 'Storage' | 'Database' | 'Frontend';
  role: string;
  rationale: string;
  interfaces: string;
}

export const TECH_STACK_ITEMS: TechStackItem[] = [
  {
    id: 'python',
    name: 'Python 3.11+',
    layer: 'Backend',
    role: 'Core backend runtime language',
    rationale: 'Clean standard library, strong typing support, and mature HTTP multipart streaming ecosystem.',
    interfaces: 'WSGI / ASGI server process',
  },
  {
    id: 'flask',
    name: 'Flask REST API',
    layer: 'Backend',
    role: 'HTTP routing, authentication & orchestration',
    rationale: 'Minimalist, auditable microframework keeping auth middleware, validation, and Telegram relay explicit.',
    interfaces: '/api/auth/* · /api/files/* · /api/dashboard/stats',
  },
  {
    id: 'telegram',
    name: 'Telegram Bot API',
    layer: 'Storage',
    role: 'Underlying binary file persistence',
    rationale: 'Eliminates external object-bucket vendor billing by relaying documents into a private storage channel.',
    interfaces: 'sendDocument · getFile · HTTPS file stream',
  },
  {
    id: 'sqlite',
    name: 'SQLite',
    layer: 'Database',
    role: 'Relational metadata & ownership index',
    rationale: 'Zero-configuration, transactional SQL database storing user records, folders, and Telegram pointers.',
    interfaces: 'Parameterized SQL queries (users, folders, files)',
  },
  {
    id: 'react',
    name: 'React + TypeScript + Tailwind',
    layer: 'Frontend',
    role: 'Editorial interface & personal file dashboard',
    rationale: 'Typed component architecture with custom SVG visualizations, accessible tables, and responsive layouts.',
    interfaces: 'REST JSON + multipart FormData + Blob downloads',
  },
  {
    id: 'rest',
    name: 'RESTful API Contracts',
    layer: 'Backend',
    role: 'Decoupled client-server boundary',
    rationale: 'Allows swapping between a Flask server, an Express adapter, or an offline sample service seamlessly.',
    interfaces: 'JSON schemas + Bearer token auth',
  },
];

export interface SecurityControlItem {
  id: string;
  title: string;
  layer: string;
  summary: string;
  mechanism: string;
}

export const SECURITY_CONTROLS: SecurityControlItem[] = [
  {
    id: 'auth',
    title: 'User Authentication & Password Hashing',
    layer: 'Identity',
    summary: 'Credentials are verified exclusively on the server using salted scrypt or bcrypt password hashes.',
    mechanism: 'Per-user 16-byte random salt + constant-time digest comparison.',
  },
  {
    id: 'ownership',
    title: 'Strict User-Specific File Ownership',
    layer: 'Authorization',
    summary: 'Every file record carries an immutable owner user_id foreign key checked before read or delete.',
    mechanism: 'Cross-user access attempts return HTTP 403 Forbidden immediately.',
  },
  {
    id: 'bot-token',
    title: 'Server-Side Bot Token Isolation',
    layer: 'Secrets',
    summary: 'Telegram Bot Tokens and storage channel IDs live solely in server environment variables.',
    mechanism: 'Browser clients never communicate directly with api.telegram.org.',
  },
  {
    id: 'session',
    title: 'In-Memory Bearer Session Management',
    layer: 'Sessions',
    summary: 'Signed session tokens carry expiration timestamps and revocation IDs verified per request.',
    mechanism: 'Tokens are held in application memory rather than localStorage.',
  },
  {
    id: 'validation',
    title: 'File & Path Input Validation',
    layer: 'Integrity',
    summary: 'Filenames are sanitized, payload sizes are bounded, and MIME headers include nosniff.',
    mechanism: 'Prevents path traversal, oversized uploads, and inline script execution.',
  },
  {
    id: 'honest-scope',
    title: 'Transparent Threat Model Scope',
    layer: 'Disclosure',
    summary: 'Access control, TLS transport, and private channel isolation protect files in transit and on the API.',
    mechanism: 'Client-side zero-knowledge encryption is not claimed unless explicitly added.',
  },
];

export const SAMPLE_UPLOAD_ACTIVITY = [
  { day: 'Mon', documents: 4, images: 3, code: 2, totalMB: 11.4 },
  { day: 'Tue', documents: 6, images: 5, code: 3, totalMB: 18.2 },
  { day: 'Wed', documents: 3, images: 7, code: 4, totalMB: 24.6 },
  { day: 'Thu', documents: 8, images: 4, code: 5, totalMB: 21.1 },
  { day: 'Fri', documents: 5, images: 6, code: 6, totalMB: 29.8 },
  { day: 'Sat', documents: 2, images: 3, code: 4, totalMB: 12.5 },
  { day: 'Sun', documents: 4, images: 2, code: 3, totalMB: 9.7 },
];

export const SAMPLE_CATEGORY_BREAKDOWN = [
  { category: 'Documents', count: 32, share: 32, sizeMB: 48.4 },
  { category: 'Images', count: 30, share: 30, sizeMB: 62.1 },
  { category: 'Code & Data', count: 22, share: 22, sizeMB: 14.8 },
  { category: 'Archives', count: 10, share: 10, sizeMB: 89.2 },
  { category: 'Media & Other', count: 6, share: 6, sizeMB: 31.5 },
];

export const SAMPLE_HEATMAP_HOURS = ['00–04', '04–08', '08–12', '12–16', '16–20', '20–24'];
export const SAMPLE_HEATMAP_DAYS = [
  { day: 'Documents', values: [1, 2, 7, 9, 8, 5] },
  { day: 'Images', values: [0, 3, 6, 8, 9, 4] },
  { day: 'Code & Data', values: [2, 1, 5, 7, 4, 3] },
  { day: 'Archives', values: [1, 0, 2, 4, 2, 1] },
  { day: 'Media', values: [0, 1, 1, 2, 1, 1] },
];

export interface ApiEndpointDoc {
  method: 'POST' | 'GET' | 'DELETE';
  path: string;
  auth: 'Public' | 'Bearer Token';
  purpose: string;
  requestExample: string;
  responseExample: string;
}

export const API_ENDPOINTS_DOC: ApiEndpointDoc[] = [
  {
    method: 'POST',
    path: '/api/auth/register',
    auth: 'Public',
    purpose: 'Create a user account with salted password hash and initialize default folders.',
    requestExample: '{ "fullName": "Ada Lovelace", "email": "ada@example.org", "password": "••••••••" }',
    responseExample: '201 Created · { "token": "<jwt-or-hmac>", "user": { "id", "fullName", "email", "createdAt" } }',
  },
  {
    method: 'POST',
    path: '/api/auth/login',
    auth: 'Public',
    purpose: 'Authenticate user credentials and issue a session Bearer token.',
    requestExample: '{ "email": "ada@example.org", "password": "••••••••" }',
    responseExample: '200 OK · { "token": "<jwt-or-hmac>", "user": { "id", "fullName", "email" } }',
  },
  {
    method: 'POST',
    path: '/api/auth/logout',
    auth: 'Bearer Token',
    purpose: 'Revoke the active session token on the backend.',
    requestExample: 'Header: Authorization: Bearer <token>',
    responseExample: '200 OK · { "ok": true }',
  },
  {
    method: 'GET',
    path: '/api/auth/me',
    auth: 'Bearer Token',
    purpose: 'Return the authenticated user profile for session verification.',
    requestExample: 'Header: Authorization: Bearer <token>',
    responseExample: '200 OK · { "user": { "id", "fullName", "email", "createdAt" } }',
  },
  {
    method: 'POST',
    path: '/api/files/upload',
    auth: 'Bearer Token',
    purpose: 'Accept multipart files, relay to Telegram storage channel, and index metadata in SQLite.',
    requestExample: 'FormData: files[] + optional folderId',
    responseExample: '201 Created · { "files": [{ "id", "fileName", "telegramFileId", "telegramMessageId", "sizeBytes" }] }',
  },
  {
    method: 'GET',
    path: '/api/files',
    auth: 'Bearer Token',
    purpose: 'List all files owned by the authenticated user.',
    requestExample: 'Header: Authorization: Bearer <token>',
    responseExample: '200 OK · { "files": [ ...StoredFileRecord ] }',
  },
  {
    method: 'GET',
    path: '/api/files/:id/download',
    auth: 'Bearer Token',
    purpose: 'Verify ownership, fetch bytes from Telegram via Bot API, and stream to client.',
    requestExample: 'Header: Authorization: Bearer <token> (?inline=1 for preview)',
    responseExample: '200 OK · Binary stream with Content-Disposition & X-Content-Type-Options: nosniff',
  },
  {
    method: 'DELETE',
    path: '/api/files/:id',
    auth: 'Bearer Token',
    purpose: 'Verify ownership and remove file metadata index record.',
    requestExample: 'Header: Authorization: Bearer <token>',
    responseExample: '200 OK · { "ok": true, "id": "..." }',
  },
  {
    method: 'GET',
    path: '/api/dashboard/stats',
    auth: 'Bearer Token',
    purpose: 'Compute storage totals, category distributions, size buckets, and recent activity from SQLite.',
    requestExample: 'Header: Authorization: Bearer <token>',
    responseExample: '200 OK · { "totalFiles", "totalBytes", "categoryBreakdown", "uploadActivityByDate" }',
  },
];
