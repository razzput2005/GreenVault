import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3001);
const DB_PATH = join(__dirname, 'portal.db');

const svgAvatar = (seed, background) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <rect width="120" height="120" rx="24" fill="${background}" />
      <circle cx="60" cy="46" r="22" fill="rgba(255,255,255,0.2)" />
      <path d="M24 98c7-18 24-26 36-26s29 8 36 26" fill="rgba(255,255,255,0.2)" />
      <text x="50%" y="56%" dominant-baseline="middle" text-anchor="middle" font-size="34" font-family="Georgia, serif" fill="#ffffff">${seed}</text>
    </svg>
  `)}`;

const getInitials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'U';

const avatarPalette = ['#4a7c59', '#5d8f69', '#6c9f74', '#7ca982', '#3f674b'];
const pickAvatarColor = (value) => {
  const score = [...value].reduce((total, character) => total + character.charCodeAt(0), 0);
  return avatarPalette[score % avatarPalette.length];
};

const formatBytes = (size) => {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const normalizeEmail = (value) => String(value ?? '').trim().toLowerCase();
const parseHobbies = (value) =>
  String(value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const hashPassword = (password, salt = randomBytes(16).toString('hex')) => {
  const hash = scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash };
};

const verifyPassword = (password, salt, expectedHash) => {
  const actual = Buffer.from(scryptSync(String(password), salt, 64));
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
};

const seedUsers = [
  {
    id: 'user-admin',
    name: 'Kavita Diva',
    email: 'kavitadiva741@gmail.com',
    password: 'Kavita@2005',
    role: 'admin',
    education: 'B.A. Student',
    hobbies: ['Photography', 'Reading', 'Creative work'],
    bio: 'Administrator account for managing secure files, profile settings, and shared content.',
    avatar: svgAvatar('KD', '#4a7c59')
  },
  {
    id: 'user-demo',
    name: 'Ryan Patel',
    email: 'user@secureportal.dev',
    password: 'User@123',
    role: 'user',
    education: 'B.Tech. Computer Science',
    hobbies: ['UI prototyping', 'Reading', 'Cycling'],
    bio: 'Productive end user who needs fast access to shared files, profile controls, and a clean responsive dashboard.',
    avatar: svgAvatar('RP', '#7ca982')
  }
];

const seedFiles = [
  {
    id: 'file-1',
    title: 'React Security Checklist',
    description: 'Frontend checklist covering protected routes, token handling, and safe state hydration.',
    category: 'Guides',
    fileName: 'react-security-checklist.txt',
    sizeLabel: '24 KB',
    uploadDate: 'March 15, 2026',
    sizeBytes: 24576,
    uploaderId: 'user-admin',
    uploaderRole: 'admin',
    sourceType: 'admin_upload',
    verificationStatus: 'verified',
    verifiedById: 'user-admin',
    verifiedByName: 'Kavita Diva',
    verifiedAt: '2026-03-15T10:00:00.000Z',
    uploadedBy: 'Kavita Diva',
    downloadUrl:
      'data:text/plain;charset=utf-8,React%20Security%20Checklist%0A-%20Validate%20session%20state%0A-%20Protect%20privileged%20actions%0A-%20Sanitize%20user%20input',
    downloadCount: 58,
    likeCount: 31,
    reviewCount: 12,
    reportCount: 0,
    ratingTotal: 58,
    ratingCount: 12,
    averageRating: 4.83,
    qualityScore: 92,
    trustScore: 96,
    recommendationScore: 95,
    examScore: 97,
    nightScore: 86,
    isAdminPick: true
  },
  {
    id: 'file-2',
    title: 'Onboarding Pack',
    description: 'Starter material for new users with dashboard overview and basic file access policy.',
    category: 'Documents',
    fileName: 'onboarding-pack.txt',
    sizeLabel: '18 KB',
    uploadDate: 'March 17, 2026',
    sizeBytes: 18432,
    uploaderId: 'user-admin',
    uploaderRole: 'admin',
    sourceType: 'admin_upload',
    verificationStatus: 'reviewed',
    verifiedById: 'user-admin',
    verifiedByName: 'Kavita Diva',
    verifiedAt: '2026-03-17T09:15:00.000Z',
    uploadedBy: 'Kavita Diva',
    downloadUrl:
      'data:text/plain;charset=utf-8,Welcome%20to%20the%20secure%20portal.%0AThis%20pack%20covers%20navigation,%20profile%20updates,%20and%20file%20access.',
    downloadCount: 41,
    likeCount: 19,
    reviewCount: 8,
    reportCount: 0,
    ratingTotal: 37,
    ratingCount: 8,
    averageRating: 4.63,
    qualityScore: 85,
    trustScore: 88,
    recommendationScore: 86,
    examScore: 90,
    nightScore: 82,
    isAdminPick: true
  },
  {
    id: 'file-3',
    title: 'DBMS Quick Revision',
    description: 'Student-shared short notes with important questions, PYQs, and last-minute revision cues.',
    category: 'Revision',
    fileName: 'dbms-quick-revision.txt',
    sizeLabel: '14 KB',
    uploadDate: 'March 21, 2026',
    sizeBytes: 14336,
    uploaderId: 'user-demo',
    uploaderRole: 'student',
    sourceType: 'student_upload',
    verificationStatus: 'verified',
    verifiedById: 'user-admin',
    verifiedByName: 'Kavita Diva',
    verifiedAt: '2026-03-21T16:30:00.000Z',
    uploadedBy: 'Ryan Patel',
    downloadUrl:
      'data:text/plain;charset=utf-8,DBMS%20Quick%20Revision%0A-%20Important%20questions%0A-%20PYQs%20and%20key%20terms%0A-%20Short%20answers%20for%20exam%20night',
    downloadCount: 74,
    likeCount: 43,
    reviewCount: 17,
    reportCount: 1,
    ratingTotal: 81,
    ratingCount: 17,
    averageRating: 4.76,
    qualityScore: 91,
    trustScore: 89,
    recommendationScore: 94,
    examScore: 95,
    nightScore: 98,
    isAdminPick: true
  }
];

const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'user')),
    education TEXT NOT NULL,
    hobbies_json TEXT NOT NULL,
    bio TEXT NOT NULL,
    avatar TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS files (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    file_name TEXT NOT NULL,
    size_label TEXT NOT NULL,
    upload_date TEXT NOT NULL,
    uploaded_by_user_id TEXT NOT NULL,
    uploaded_by_name TEXT NOT NULL,
    download_url TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uploaded_by_user_id) REFERENCES users (id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS file_metadata (
    file_id TEXT PRIMARY KEY,
    uploader_role TEXT NOT NULL CHECK (uploader_role IN ('admin', 'student', 'faculty', 'senior')),
    source_type TEXT NOT NULL CHECK (source_type IN ('admin_upload', 'student_upload', 'faculty_upload', 'senior_upload')),
    verification_status TEXT NOT NULL CHECK (verification_status IN ('unverified', 'reviewed', 'recommended', 'verified')),
    verified_by_user_id TEXT,
    verified_by_name TEXT,
    verified_at TEXT,
    size_bytes INTEGER NOT NULL DEFAULT 0,
    download_count INTEGER NOT NULL DEFAULT 0,
    like_count INTEGER NOT NULL DEFAULT 0,
    review_count INTEGER NOT NULL DEFAULT 0,
    report_count INTEGER NOT NULL DEFAULT 0,
    rating_total INTEGER NOT NULL DEFAULT 0,
    rating_count INTEGER NOT NULL DEFAULT 0,
    quality_score INTEGER NOT NULL DEFAULT 0,
    trust_score INTEGER NOT NULL DEFAULT 0,
    recommendation_score INTEGER NOT NULL DEFAULT 0,
    exam_score INTEGER NOT NULL DEFAULT 0,
    night_score INTEGER NOT NULL DEFAULT 0,
    is_admin_pick INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (file_id) REFERENCES files (id) ON DELETE CASCADE,
    FOREIGN KEY (verified_by_user_id) REFERENCES users (id) ON DELETE SET NULL
  );
  CREATE TABLE IF NOT EXISTS contact_messages (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  );
`);

const countUsers = db.prepare('SELECT COUNT(*) AS count FROM users');
const countFiles = db.prepare('SELECT COUNT(*) AS count FROM files');
const insertUser = db.prepare(`
  INSERT INTO users (
    id,
    name,
    email,
    password_hash,
    password_salt,
    role,
    education,
    hobbies_json,
    bio,
    avatar
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
const insertFile = db.prepare(`
  INSERT INTO files (
    id,
    title,
    description,
    category,
    file_name,
    size_label,
    upload_date,
    uploaded_by_user_id,
    uploaded_by_name,
    download_url
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
const insertFileMetadata = db.prepare(`
  INSERT INTO file_metadata (
    file_id,
    uploader_role,
    source_type,
    verification_status,
    verified_by_user_id,
    verified_by_name,
    verified_at,
    size_bytes,
    download_count,
    like_count,
    review_count,
    report_count,
    rating_total,
    rating_count,
    quality_score,
    trust_score,
    recommendation_score,
    exam_score,
    night_score,
    is_admin_pick,
    created_at,
    updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
const upsertFileMetadata = db.prepare(`
  INSERT INTO file_metadata (
    file_id,
    uploader_role,
    source_type,
    verification_status,
    verified_by_user_id,
    verified_by_name,
    verified_at,
    size_bytes,
    download_count,
    like_count,
    review_count,
    report_count,
    rating_total,
    rating_count,
    quality_score,
    trust_score,
    recommendation_score,
    exam_score,
    night_score,
    is_admin_pick,
    updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  ON CONFLICT(file_id) DO UPDATE SET
    uploader_role = excluded.uploader_role,
    source_type = excluded.source_type,
    verification_status = excluded.verification_status,
    verified_by_user_id = excluded.verified_by_user_id,
    verified_by_name = excluded.verified_by_name,
    verified_at = excluded.verified_at,
    size_bytes = excluded.size_bytes,
    download_count = excluded.download_count,
    like_count = excluded.like_count,
    review_count = excluded.review_count,
    report_count = excluded.report_count,
    rating_total = excluded.rating_total,
    rating_count = excluded.rating_count,
    quality_score = excluded.quality_score,
    trust_score = excluded.trust_score,
    recommendation_score = excluded.recommendation_score,
    exam_score = excluded.exam_score,
    night_score = excluded.night_score,
    is_admin_pick = excluded.is_admin_pick,
    updated_at = CURRENT_TIMESTAMP
`);
const insertContact = db.prepare(`
  INSERT INTO contact_messages (id, name, email, message)
  VALUES (?, ?, ?, ?)
`);
const insertSession = db.prepare(`
  INSERT INTO sessions (token, user_id)
  VALUES (?, ?)
`);
const deleteSession = db.prepare('DELETE FROM sessions WHERE token = ?');
const getUserById = db.prepare('SELECT * FROM users WHERE id = ?');
const getUserByEmail = db.prepare('SELECT * FROM users WHERE email = ?');
const getSessionByToken = db.prepare('SELECT * FROM sessions WHERE token = ?');
const getFileById = db.prepare('SELECT * FROM files WHERE id = ?');
const getFilesByUserId = db.prepare('SELECT * FROM files WHERE uploaded_by_user_id = ?');
const getFileMetadataById = db.prepare('SELECT * FROM file_metadata WHERE file_id = ?');
const selectFileRows = db.prepare('SELECT * FROM files ORDER BY created_at ASC, rowid ASC');
const selectFiles = db.prepare(`
  SELECT
    f.*,
    m.uploader_role,
    m.source_type,
    m.verification_status,
    m.verified_by_user_id,
    m.verified_by_name,
    m.verified_at,
    m.size_bytes,
    m.download_count,
    m.like_count,
    m.review_count,
    m.report_count,
    m.rating_total,
    m.rating_count,
    m.quality_score,
    m.trust_score,
    m.recommendation_score,
    m.exam_score,
    m.night_score,
    m.is_admin_pick
  FROM files f
  LEFT JOIN file_metadata m ON m.file_id = f.id
  ORDER BY COALESCE(m.recommendation_score, 0) DESC, COALESCE(m.trust_score, 0) DESC, f.created_at DESC, f.rowid DESC
`);
const updateFileOwnerName = db.prepare(`
  UPDATE files
  SET uploaded_by_name = ?
  WHERE uploaded_by_user_id = ?
`);
const updateVerifiedByName = db.prepare(`
  UPDATE file_metadata
  SET verified_by_name = ?
  WHERE verified_by_user_id = ?
`);
const deleteFileById = db.prepare('DELETE FROM files WHERE id = ?');
const selectUsers = db.prepare('SELECT * FROM users ORDER BY created_at ASC');

const rowToUser = (row) => {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    education: row.education,
    hobbies: JSON.parse(row.hobbies_json),
    bio: row.bio,
    avatar: row.avatar ?? undefined
  };
};

const normalizeUploaderRole = (value, fallback = 'student') => {
  if (value === 'admin' || value === 'student' || value === 'faculty' || value === 'senior') {
    return value;
  }

  return fallback;
};

const normalizeVerificationStatus = (value, uploaderRole, verifiedById, verifiedByName) => {
  if (value === 'unverified' || value === 'reviewed' || value === 'recommended' || value === 'verified') {
    return value;
  }

  if (uploaderRole === 'admin') {
    return 'verified';
  }

  if (verifiedById || verifiedByName) {
    return 'verified';
  }

  return 'unverified';
};

const parseSizeLabel = (label) => {
  const value = String(label ?? '').trim().toUpperCase();
  const match = value.match(/^([\d.]+)\s*(B|KB|MB|GB)$/);
  if (!match) {
    return 0;
  }

  const amount = Number(match[1]);
  const unit = match[2];
  const multiplier = unit === 'GB' ? 1024 ** 3 : unit === 'MB' ? 1024 ** 2 : unit === 'KB' ? 1024 : 1;
  return Math.round(amount * multiplier);
};

const fileKeywordWeights = {
  quality: [
    ['important', 4],
    ['revision', 4],
    ['summary', 3],
    ['notes', 3],
    ['guide', 2],
    ['checklist', 2],
    ['formula', 3],
    ['study', 2],
    ['quick', 2],
    ['question paper', 4],
    ['pyq', 4],
    ['important questions', 4],
    ['assignment', 2],
    ['project', 2],
    ['lecture', 1]
  ],
  exam: [
    ['pyq', 7],
    ['question paper', 7],
    ['important questions', 6],
    ['revision', 5],
    ['exam', 5],
    ['formula', 4],
    ['checklist', 3],
    ['last minute', 3],
    ['previous year', 5]
  ],
  night: [
    ['quick', 4],
    ['short', 4],
    ['notes', 4],
    ['revision', 5],
    ['important', 4],
    ['summary', 3],
    ['pyq', 5],
    ['question paper', 4],
    ['last minute', 4],
    ['important questions', 5]
  ]
};

const textOfFile = (file) =>
  `${file.title} ${file.description} ${file.category} ${file.fileName}`.toLowerCase();

const weightedKeywordScore = (text, weights, maxScore) => {
  const score = weights.reduce((total, [keyword, weight]) => (text.includes(keyword) ? total + weight : total), 0);
  return Math.min(maxScore, score);
};

const completenessScore = (file) => {
  let score = 0;
  if (file.title.trim()) score += 10;
  if (file.description.trim()) score += 10;
  if (file.category.trim()) score += 5;
  if (file.fileName.trim()) score += 5;
  if (file.sizeBytes > 0) score += 5;
  return Math.min(35, score);
};

const sourceQualityScore = (role) => {
  switch (role) {
    case 'admin':
      return 10;
    case 'faculty':
      return 8;
    case 'senior':
      return 6;
    default:
      return 4;
  }
};

const verificationQualityScore = (status) => {
  switch (status) {
    case 'verified':
      return 10;
    case 'recommended':
      return 8;
    case 'reviewed':
      return 5;
    default:
      return 0;
  }
};

const engagementQualityScore = (file) =>
  Math.min(
    25,
    Math.max(
      0,
      file.downloadCount * 1.2 + file.likeCount * 2.1 + file.reviewCount * 1.4 + file.averageRating * 2.3 - file.reportCount * 5
    )
  );

const baseTrustScore = (role) => {
  switch (role) {
    case 'admin':
      return 72;
    case 'faculty':
      return 64;
    case 'senior':
      return 58;
    default:
      return 48;
  }
};

const verificationTrustBonus = (status) => {
  switch (status) {
    case 'verified':
      return 18;
    case 'recommended':
      return 12;
    case 'reviewed':
      return 8;
    default:
      return 0;
  }
};

const sourcePriorityBonus = (role) => {
  switch (role) {
    case 'admin':
      return 4;
    case 'faculty':
      return 3;
    case 'senior':
      return 2;
    default:
      return 0;
  }
};

const sizeToShortNoteScore = (sizeBytes) => {
  if (sizeBytes <= 12 * 1024) return 18;
  if (sizeBytes <= 20 * 1024) return 15;
  if (sizeBytes <= 32 * 1024) return 12;
  if (sizeBytes <= 48 * 1024) return 8;
  if (sizeBytes <= 96 * 1024) return 4;
  return 0;
};

const sizeToExamScore = (sizeBytes) => {
  if (sizeBytes <= 20 * 1024) return 10;
  if (sizeBytes <= 40 * 1024) return 8;
  if (sizeBytes <= 80 * 1024) return 5;
  return 2;
};

const calculateFileMetrics = (file) => {
  const text = textOfFile(file);
  const quality = Math.max(
    0,
    Math.min(
      100,
      completenessScore(file) +
        weightedKeywordScore(text, fileKeywordWeights.quality, 20) +
        engagementQualityScore(file) +
        verificationQualityScore(file.verificationStatus) +
        sourceQualityScore(file.uploaderRole)
    )
  );

  const trust = Math.max(
    0,
    Math.min(
      100,
      baseTrustScore(file.uploaderRole) +
        verificationTrustBonus(file.verificationStatus) +
        Math.min(18, Math.max(0, file.downloadCount * 1.1 + file.likeCount * 1.8 + file.reviewCount * 1.2 + file.averageRating * 2.2 - file.reportCount * 6)) +
        Math.round(quality * 0.12)
    )
  );

  const recommendation = Math.max(
    0,
    Math.min(
      100,
      quality * 0.46 +
        trust * 0.34 +
        Math.min(10, file.likeCount * 0.5 + file.downloadCount * 0.35 + file.averageRating * 1.2) +
        sourcePriorityBonus(file.uploaderRole) +
        (file.verificationStatus === 'verified' ? 3 : file.verificationStatus === 'recommended' ? 2 : file.verificationStatus === 'reviewed' ? 1 : 0)
    )
  );

  const exam = Math.max(
    0,
    Math.min(
      100,
      trust * 0.28 +
        quality * 0.22 +
        weightedKeywordScore(text, fileKeywordWeights.exam, 20) +
        sizeToExamScore(file.sizeBytes) +
        verificationTrustBonus(file.verificationStatus) / 2 +
        sourcePriorityBonus(file.uploaderRole) * 1.5
    )
  );

  const night = Math.max(
    0,
    Math.min(
      100,
      trust * 0.26 +
        quality * 0.18 +
        weightedKeywordScore(text, fileKeywordWeights.night, 20) +
        sizeToShortNoteScore(file.sizeBytes) +
        sourcePriorityBonus(file.uploaderRole) * 1.5
    )
  );

  return {
    qualityScore: Math.round(quality),
    trustScore: Math.round(trust),
    recommendationScore: Math.round(recommendation),
    examScore: Math.round(exam),
    nightScore: Math.round(night),
    isAdminPick: file.uploaderRole === 'admin' || file.verificationStatus === 'recommended' || file.verificationStatus === 'verified'
  };
};

const buildFileRecord = (row, metadata = {}) => {
  const user = getUserById.get(row.uploaded_by_user_id);
  const inferredRole = normalizeUploaderRole(metadata.uploader_role ?? (user?.role === 'admin' ? 'admin' : 'student'));
  const uploaderId = row.uploaded_by_user_id;
  const uploadedBy = row.uploaded_by_name;
  const sizeBytes = Number(metadata.size_bytes ?? parseSizeLabel(row.size_label));
  const verificationStatus = normalizeVerificationStatus(
    metadata.verification_status,
    inferredRole,
    metadata.verified_by_user_id ?? null,
    metadata.verified_by_name ?? null
  );
  const verifiedById = metadata.verified_by_user_id ?? (verificationStatus !== 'unverified' && inferredRole === 'admin' ? uploaderId : null);
  const verifiedByName = metadata.verified_by_name ?? (verificationStatus !== 'unverified' && inferredRole === 'admin' ? uploadedBy : null);
  const baseFile = {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    fileName: row.file_name,
    sizeLabel: row.size_label,
    uploadDate: row.upload_date,
    sizeBytes,
    uploaderId,
    uploaderRole: inferredRole,
    sourceType: metadata.source_type ?? `${inferredRole}_upload`,
    verificationStatus,
    verifiedById,
    verifiedByName,
    verifiedAt: metadata.verified_at ?? null,
    uploadedBy,
    downloadUrl: row.download_url,
    downloadCount: Number(metadata.download_count ?? 0),
    likeCount: Number(metadata.like_count ?? 0),
    reviewCount: Number(metadata.review_count ?? 0),
    reportCount: Number(metadata.report_count ?? 0),
    ratingTotal: Number(metadata.rating_total ?? 0),
    ratingCount: Number(metadata.rating_count ?? 0),
    averageRating:
      Number(metadata.rating_count ?? 0) > 0 ? Number(metadata.rating_total ?? 0) / Number(metadata.rating_count ?? 0) : 0,
    qualityScore: Number(metadata.quality_score ?? 0),
    trustScore: Number(metadata.trust_score ?? 0),
    recommendationScore: Number(metadata.recommendation_score ?? 0),
    examScore: Number(metadata.exam_score ?? 0),
    nightScore: Number(metadata.night_score ?? 0),
    isAdminPick: Boolean(metadata.is_admin_pick)
  };

  const metrics = calculateFileMetrics(baseFile);
  return {
    ...baseFile,
    ...metrics
  };
};

const persistFileMetadata = (row, metadata = {}) => {
  const record = buildFileRecord(row, metadata);
  upsertFileMetadata.run(
    record.id,
    record.uploaderRole,
    record.sourceType,
    record.verificationStatus,
    record.verifiedById,
    record.verifiedByName,
    record.verifiedAt,
    record.sizeBytes,
    record.downloadCount,
    record.likeCount,
    record.reviewCount,
    record.reportCount,
    record.ratingTotal,
    record.ratingCount,
    record.qualityScore,
    record.trustScore,
    record.recommendationScore,
    record.examScore,
    record.nightScore,
    record.isAdminPick ? 1 : 0
  );
  return record;
};

const rowToFile = (row) =>
  buildFileRecord(
    {
      id: row.id,
      title: row.title,
      description: row.description,
      category: row.category,
      file_name: row.file_name,
      size_label: row.size_label,
      upload_date: row.upload_date,
      uploaded_by_user_id: row.uploaded_by_user_id,
      uploaded_by_name: row.uploaded_by_name,
      download_url: row.download_url
    },
    row.uploader_role !== undefined || row.source_type !== undefined || row.verification_status !== undefined || row.size_bytes !== undefined
      ? {
          uploader_role: row.uploader_role,
          source_type: row.source_type,
          verification_status: row.verification_status,
          verified_by_user_id: row.verified_by_user_id,
          verified_by_name: row.verified_by_name,
          verified_at: row.verified_at,
          size_bytes: row.size_bytes,
          download_count: row.download_count,
          like_count: row.like_count,
          review_count: row.review_count,
          report_count: row.report_count,
          rating_total: row.rating_total,
          rating_count: row.rating_count,
          quality_score: row.quality_score,
          trust_score: row.trust_score,
          recommendation_score: row.recommendation_score,
          exam_score: row.exam_score,
          night_score: row.night_score,
          is_admin_pick: row.is_admin_pick
        }
      : {
          uploader_role: undefined,
          source_type: undefined,
          verification_status: undefined,
          verified_by_user_id: undefined,
          verified_by_name: undefined,
          verified_at: undefined,
          size_bytes: 0,
          download_count: 0,
          like_count: 0,
          review_count: 0,
          report_count: 0,
          rating_total: 0,
          rating_count: 0,
          quality_score: 0,
          trust_score: 0,
          recommendation_score: 0,
          exam_score: 0,
          night_score: 0,
          is_admin_pick: 0
        }
  );

const getFiles = () => selectFiles.all().map(rowToFile);

const ensureFileMetadata = () => {
  for (const fileRow of selectFileRows.all()) {
    const metadataRow = getFileMetadataById.get(fileRow.id) ?? {};
    persistFileMetadata(fileRow, metadataRow);
  }
};

const seedDatabase = () => {
  const seedUserInsert = db.prepare(`
    INSERT OR IGNORE INTO users (
      id,
      name,
      email,
      password_hash,
      password_salt,
      role,
      education,
      hobbies_json,
      bio,
      avatar
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const seedFileInsert = db.prepare(`
    INSERT OR IGNORE INTO files (
      id,
      title,
      description,
      category,
      file_name,
      size_label,
      upload_date,
      uploaded_by_user_id,
      uploaded_by_name,
      download_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const user of seedUsers) {
    const { salt, hash } = hashPassword(user.password);
    seedUserInsert.run(
      user.id,
      user.name,
      normalizeEmail(user.email),
      hash,
      salt,
      user.role,
      user.education,
      JSON.stringify(user.hobbies),
      user.bio,
      user.avatar
    );
  }

  for (const file of seedFiles) {
    seedFileInsert.run(
      file.id,
      file.title,
      file.description,
      file.category,
      file.fileName,
      file.sizeLabel,
      file.uploadDate,
      file.uploaderId,
      file.uploadedBy,
      file.downloadUrl
    );

    const fileRow = getFileById.get(file.id);
    if (!fileRow) {
      continue;
    }

    persistFileMetadata(fileRow, {
      uploader_role: file.uploaderRole,
      source_type: file.sourceType,
      verification_status: file.verificationStatus,
      verified_by_user_id: file.verifiedById ?? null,
      verified_by_name: file.verifiedByName ?? null,
      verified_at: file.verifiedAt ?? null,
      size_bytes: file.sizeBytes,
      download_count: file.downloadCount,
      like_count: file.likeCount,
      review_count: file.reviewCount,
      report_count: file.reportCount,
      rating_total: file.ratingTotal,
      rating_count: file.ratingCount,
      quality_score: file.qualityScore,
      trust_score: file.trustScore,
      recommendation_score: file.recommendationScore,
      exam_score: file.examScore,
      night_score: file.nightScore,
      is_admin_pick: file.isAdminPick ? 1 : 0
    });
  }

  ensureFileMetadata();
};const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, X-Session-Id',
  'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
  'Content-Type': 'application/json; charset=utf-8'
};

const sendJson = (res, statusCode, payload, extraHeaders = {}) => {
  res.writeHead(statusCode, { ...corsHeaders, ...extraHeaders });
  res.end(JSON.stringify(payload));
};

const sendNoContent = (res) => {
  res.writeHead(204, corsHeaders);
  res.end();
};

const readJsonBody = async (req) => {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }

  if (chunks.length === 0) {
    return {};
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) {
    return {};
  }

  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('Invalid JSON body.');
  }
};

const getSessionToken = (req) => String(req.headers['x-session-id'] ?? '').trim();

const createSession = (userId) => {
  const token = `session-${randomUUID()}`;
  insertSession.run(token, userId);
  return token;
};

const resolveSession = (token, { migrateLegacy = true } = {}) => {
  if (!token) {
    return null;
  }

  const sessionRow = getSessionByToken.get(token);
  if (sessionRow) {
    const user = rowToUser(getUserById.get(sessionRow.user_id));
    return user ? { user, sessionId: token } : null;
  }

  const legacyUser = rowToUser(getUserById.get(token));
  if (!legacyUser) {
    return null;
  }

  if (!migrateLegacy) {
    return { user: legacyUser, sessionId: token };
  }

  const sessionId = createSession(legacyUser.id);
  return { user: legacyUser, sessionId };
};

const requireSession = (req, res) => {
  const resolved = resolveSession(getSessionToken(req));
  if (!resolved) {
    sendJson(res, 401, { error: 'Unauthorized.' });
    return null;
  }
  return resolved;
};

const ensureAdmin = (req, res) => {
  const resolved = requireSession(req, res);
  if (!resolved) {
    return null;
  }

  if (resolved.user.role !== 'admin') {
    sendJson(res, 403, { error: 'Only admins can perform this action.' });
    return null;
  }

  return resolved;
};

const updateUserProfile = (userId, updates) => {
  const currentUser = getUserById.get(userId);
  if (!currentUser) {
    return null;
  }

  const nextName = typeof updates.name === 'string' && updates.name.trim() ? updates.name.trim() : currentUser.name;
  const nextEducation =
    typeof updates.education === 'string' && updates.education.trim()
      ? updates.education.trim()
      : currentUser.education;
  const nextBio = typeof updates.bio === 'string' ? updates.bio : currentUser.bio;
  const nextAvatar = typeof updates.avatar === 'string' ? updates.avatar : currentUser.avatar;
  const nextHobbies = Array.isArray(updates.hobbies)
    ? updates.hobbies.map((item) => String(item).trim()).filter(Boolean)
    : typeof updates.hobbies === 'string'
      ? parseHobbies(updates.hobbies)
      : JSON.parse(currentUser.hobbies_json);

  db.prepare(`
    UPDATE users
    SET name = ?, education = ?, hobbies_json = ?, bio = ?, avatar = ?
    WHERE id = ?
  `).run(nextName, nextEducation, JSON.stringify(nextHobbies), nextBio, nextAvatar, userId);

  if (nextName !== currentUser.name) {
    updateFileOwnerName.run(nextName, userId);
    updateVerifiedByName.run(nextName, userId);
  }

  return rowToUser(getUserById.get(userId));
};

const routes = {
  async health(res) {
    sendJson(res, 200, { ok: true, database: 'sqlite' });
  },

  async session(req, res) {
    const resolved = resolveSession(getSessionToken(req));
    if (!resolved) {
      sendJson(res, 200, { user: null });
      return;
    }

    sendJson(res, 200, resolved);
  },

  async login(req, res, body) {
    const email = normalizeEmail(body.email);
    const password = String(body.password ?? '');

    if (!email || !password) {
      sendJson(res, 400, { error: 'Email and password are required.' });
      return;
    }

    const userRow = getUserByEmail.get(email);
    if (!userRow || !verifyPassword(password, userRow.password_salt, userRow.password_hash)) {
      sendJson(res, 401, { error: 'Invalid email or password.' });
      return;
    }

    const user = rowToUser(userRow);
    const sessionId = createSession(user.id);
    sendJson(res, 200, { user, sessionId });
  },

  async register(req, res, body) {
    const name = String(body.name ?? '').trim();
    const email = normalizeEmail(body.email);
    const password = String(body.password ?? '');
    const education = String(body.education ?? '').trim();
    const bio = String(body.bio ?? '').trim();

    if (!name || !email || !password || !education || !bio) {
      sendJson(res, 400, { error: 'All registration fields are required.' });
      return;
    }

    const existing = getUserByEmail.get(email);
    if (existing) {
      sendJson(res, 409, { error: 'An account with that email already exists.' });
      return;
    }

    const hobbies = parseHobbies(body.hobbies);
    const userId = `user-${randomUUID()}`;
    const { salt, hash } = hashPassword(password);
    const avatar = svgAvatar(getInitials(name), pickAvatarColor(name));

    insertUser.run(
      userId,
      name,
      email,
      hash,
      salt,
      'user',
      education,
      JSON.stringify(hobbies),
      bio,
      avatar
    );

    const user = rowToUser(getUserById.get(userId));
    const sessionId = createSession(user.id);
    sendJson(res, 201, { user, sessionId });
  },

  async logout(req, res) {
    const token = getSessionToken(req);
    if (token) {
      deleteSession.run(token);
    }
    sendJson(res, 200, { ok: true });
  },

  async files(res) {
    sendJson(res, 200, { files: getFiles() });
  },

  async updateProfile(req, res, userId, body) {
    const resolved = requireSession(req, res);
    if (!resolved) {
      return;
    }

    if (resolved.user.id !== userId && resolved.user.role !== 'admin') {
      sendJson(res, 403, { error: 'You can only update your own profile.' });
      return;
    }

    const updated = updateUserProfile(userId, body);
    if (!updated) {
      sendJson(res, 404, { error: 'User not found.' });
      return;
    }

    sendJson(res, 200, { user: updated, sessionId: resolved.sessionId });
  },

  async uploadFile(req, res, body) {
    const resolved = requireSession(req, res);
    if (!resolved) {
      return;
    }

    const title = String(body.title ?? '').trim();
    const description = String(body.description ?? '').trim();
    const category = String(body.category ?? '').trim();
    const fileName = String(body.fileName ?? '').trim();
    const downloadUrl = String(body.downloadUrl ?? '').trim();
    const sizeBytes = Number(body.sizeBytes ?? 0);

    if (!title || !description || !category || !fileName || !downloadUrl || !Number.isFinite(sizeBytes) || sizeBytes <= 0) {
      sendJson(res, 400, { error: 'Title, description, category, and file content are required.' });
      return;
    }

    const uploaderRole = resolved.user.role === 'admin' ? 'admin' : 'student';
    const now = new Date();
    const file = {
      id: `file-${randomUUID()}`,
      title,
      description,
      category,
      fileName,
      sizeLabel: formatBytes(sizeBytes),
      uploadDate: now.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      }),
      uploadedByUserId: resolved.user.id,
      uploadedByName: resolved.user.name,
      downloadUrl
    };

    insertFile.run(
      file.id,
      file.title,
      file.description,
      file.category,
      file.fileName,
      file.sizeLabel,
      file.uploadDate,
      file.uploadedByUserId,
      file.uploadedByName,
      file.downloadUrl
    );

    const fileRow = getFileById.get(file.id);
    if (fileRow) {
      persistFileMetadata(fileRow, {
        uploader_role: uploaderRole,
        source_type: `${uploaderRole}_upload`,
        verification_status: uploaderRole === 'admin' ? 'verified' : 'unverified',
        verified_by_user_id: uploaderRole === 'admin' ? resolved.user.id : null,
        verified_by_name: uploaderRole === 'admin' ? resolved.user.name : null,
        verified_at: uploaderRole === 'admin' ? now.toISOString() : null,
        size_bytes: sizeBytes,
        download_count: 0,
        like_count: 0,
        review_count: 0,
        report_count: 0,
        rating_total: 0,
        rating_count: 0,
        quality_score: 0,
        trust_score: 0,
        recommendation_score: 0,
        exam_score: 0,
        night_score: 0,
        is_admin_pick: uploaderRole === 'admin' ? 1 : 0
      });
    }

    sendJson(res, 201, { files: getFiles() });
  },

  async fileEngagement(req, res, fileId, body) {
    const resolved = requireSession(req, res);
    if (!resolved) {
      return;
    }

    const fileRow = getFileById.get(fileId);
    if (!fileRow) {
      sendJson(res, 404, { error: 'File not found.' });
      return;
    }

    const metadataRow = getFileMetadataById.get(fileId) ?? {};
    const currentRecord = buildFileRecord(fileRow, metadataRow);
    const action = String(body.action ?? '').trim();
    const rating = Number(body.rating ?? 0);

    if (!['download', 'like', 'report', 'review'].includes(action)) {
      sendJson(res, 400, { error: 'Invalid file action.' });
      return;
    }

    const nextRecord = { ...currentRecord };
    if (action === 'download') {
      nextRecord.downloadCount += 1;
    }

    if (action === 'like') {
      nextRecord.likeCount += 1;
    }

    if (action === 'report') {
      nextRecord.reportCount += 1;
    }

    if (action === 'review') {
      const clampedRating = Math.min(5, Math.max(1, Math.round(rating || 0)));
      nextRecord.reviewCount += 1;
      nextRecord.ratingCount += 1;
      nextRecord.ratingTotal += clampedRating;
      nextRecord.averageRating = nextRecord.ratingCount > 0 ? nextRecord.ratingTotal / nextRecord.ratingCount : 0;
    }

    const metrics = calculateFileMetrics(nextRecord);
    upsertFileMetadata.run(
      nextRecord.id,
      nextRecord.uploaderRole,
      nextRecord.sourceType,
      nextRecord.verificationStatus,
      nextRecord.verifiedById,
      nextRecord.verifiedByName,
      nextRecord.verifiedAt,
      nextRecord.sizeBytes,
      nextRecord.downloadCount,
      nextRecord.likeCount,
      nextRecord.reviewCount,
      nextRecord.reportCount,
      nextRecord.ratingTotal,
      nextRecord.ratingCount,
      metrics.qualityScore,
      metrics.trustScore,
      metrics.recommendationScore,
      metrics.examScore,
      metrics.nightScore,
      metrics.isAdminPick ? 1 : 0
    );

    sendJson(res, 200, { files: getFiles() });
  },

  async fileVerification(req, res, fileId, body) {
    const resolved = ensureAdmin(req, res);
    if (!resolved) {
      return;
    }

    const fileRow = getFileById.get(fileId);
    if (!fileRow) {
      sendJson(res, 404, { error: 'File not found.' });
      return;
    }

    const status = String(body.status ?? '').trim();
    if (!['unverified', 'reviewed', 'recommended', 'verified'].includes(status)) {
      sendJson(res, 400, { error: 'Invalid verification status.' });
      return;
    }

    const metadataRow = getFileMetadataById.get(fileId) ?? {};
    const currentRecord = buildFileRecord(fileRow, metadataRow);
    const now = new Date();
    const nextRecord = {
      ...currentRecord,
      verificationStatus: status,
      verifiedById: status === 'unverified' ? null : resolved.user.id,
      verifiedByName: status === 'unverified' ? null : resolved.user.name,
      verifiedAt: status === 'unverified' ? null : now.toISOString()
    };

    const metrics = calculateFileMetrics(nextRecord);
    upsertFileMetadata.run(
      nextRecord.id,
      nextRecord.uploaderRole,
      nextRecord.sourceType,
      nextRecord.verificationStatus,
      nextRecord.verifiedById,
      nextRecord.verifiedByName,
      nextRecord.verifiedAt,
      nextRecord.sizeBytes,
      nextRecord.downloadCount,
      nextRecord.likeCount,
      nextRecord.reviewCount,
      nextRecord.reportCount,
      nextRecord.ratingTotal,
      nextRecord.ratingCount,
      metrics.qualityScore,
      metrics.trustScore,
      metrics.recommendationScore,
      metrics.examScore,
      metrics.nightScore,
      metrics.isAdminPick ? 1 : 0
    );

    sendJson(res, 200, { files: getFiles() });
  },
  async deleteFile(req, res, fileId) {
    const resolved = ensureAdmin(req, res);
    if (!resolved) {
      return;
    }

    const file = getFileById.get(fileId);
    if (!file) {
      sendJson(res, 404, { error: 'File not found.' });
      return;
    }

    deleteFileById.run(fileId);
    sendJson(res, 200, { files: getFiles() });
  },

  async contact(req, res, body) {
    const name = String(body.name ?? '').trim();
    const email = normalizeEmail(body.email);
    const message = String(body.message ?? '').trim();

    if (!name || !email || !message) {
      sendJson(res, 400, { error: 'Name, email, and message are required.' });
      return;
    }

    insertContact.run(`contact-${randomUUID()}`, name, email, message);
    sendJson(res, 201, { ok: true });
  }
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

  if (req.method === 'OPTIONS') {
    sendNoContent(res);
    return;
  }

  if (!url.pathname.startsWith('/api')) {
    sendJson(res, 404, { error: 'Not found.' });
    return;
  }

  try {
    if (req.method === 'GET' && url.pathname === '/api/health') {
      await routes.health(res);
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/session') {
      await routes.session(req, res);
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/files') {
      await routes.files(res);
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/login') {
      const body = await readJsonBody(req);
      await routes.login(req, res, body);
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/register') {
      const body = await readJsonBody(req);
      await routes.register(req, res, body);
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/logout') {
      await routes.logout(req, res);
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/contact') {
      const body = await readJsonBody(req);
      await routes.contact(req, res, body);
      return;
    }

    const userMatch = url.pathname.match(/^\/api\/users\/([^/]+)$/);
    if (req.method === 'PATCH' && userMatch) {
      const body = await readJsonBody(req);
      await routes.updateProfile(req, res, decodeURIComponent(userMatch[1]), body);
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/files') {
      const body = await readJsonBody(req);
      await routes.uploadFile(req, res, body);
      return;
    }

    const fileEngagementMatch = url.pathname.match(/^\/api\/files\/([^/]+)\/engagement$/);
    if (req.method === 'POST' && fileEngagementMatch) {
      const body = await readJsonBody(req);
      await routes.fileEngagement(req, res, decodeURIComponent(fileEngagementMatch[1]), body);
      return;
    }

    const fileVerificationMatch = url.pathname.match(/^\/api\/files\/([^/]+)\/verification$/);
    if (req.method === 'PATCH' && fileVerificationMatch) {
      const body = await readJsonBody(req);
      await routes.fileVerification(req, res, decodeURIComponent(fileVerificationMatch[1]), body);
      return;
    }

    const fileMatch = url.pathname.match(/^\/api\/files\/([^/]+)$/);
    if (req.method === 'DELETE' && fileMatch) {
      await routes.deleteFile(req, res, decodeURIComponent(fileMatch[1]));
      return;
    }

    sendJson(res, 404, { error: 'Not found.' });
  } catch (error) {
    sendJson(res, 500, {
      error: error instanceof Error ? error.message : 'Server error.'
    });
  }
});

server.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});













