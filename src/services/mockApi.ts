import { adminSeedUser, seedFiles, seedUsers } from '../data/mockData';
import {
  calculateFileMetrics,
  parseSizeLabel,
  sortByRecommendation,
  sourceLabelFromRole,
  sourceTypeToRole
} from '../utils/fileInsights';
import type {
  AppFile,
  ContactForm,
  Credentials,
  FileAction,
  FileSourceType,
  FileVerificationStatus,
  RegisterPayload,
  StoredUser,
  UploadPayload,
  User,
  UploaderRole
} from '../types';

const USERS_KEY = 'secure-portal-users';
const FILES_KEY = 'secure-portal-files';
const SESSION_KEY = 'secure-portal-session';
const CONTACT_KEY = 'secure-portal-contact-messages';

const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

const readJson = <T,>(key: string, fallback: T): T => {
  const value = localStorage.getItem(key);
  if (!value) {
    localStorage.setItem(key, JSON.stringify(fallback));
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    localStorage.setItem(key, JSON.stringify(fallback));
    return fallback;
  }
};

const writeJson = <T,>(key: string, value: T) => {
  localStorage.setItem(key, JSON.stringify(value));
};

const toUser = ({ password: _password, ...user }: StoredUser): User => user;

const normalizeUploaderRole = (value: unknown): UploaderRole => {
  if (value === 'admin' || value === 'student' || value === 'faculty' || value === 'senior') {
    return value;
  }

  return 'student';
};

const normalizeVerificationStatus = (
  value: unknown,
  uploaderRole: UploaderRole,
  verifiedById: string | null | undefined,
  verifiedByName: string | null | undefined
): FileVerificationStatus => {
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

const inferRoleFromFile = (entry: Partial<AppFile> & Record<string, unknown>): UploaderRole => {
  if (entry.uploaderRole) {
    return normalizeUploaderRole(entry.uploaderRole);
  }

  if (entry.uploaderId === adminSeedUser.id || entry.uploadedBy === adminSeedUser.name) {
    return 'admin';
  }

  if (entry.uploaderId === 'user-demo' || entry.uploadedBy === 'Ryan Patel') {
    return 'student';
  }

  return 'student';
};

const inferUploaderId = (entry: Partial<AppFile> & Record<string, unknown>) => {
  if (typeof entry.uploaderId === 'string' && entry.uploaderId.trim()) {
    return entry.uploaderId.trim();
  }

  if (typeof entry.uploadedByUserId === 'string' && entry.uploadedByUserId.trim()) {
    return entry.uploadedByUserId.trim();
  }

  if (entry.uploadedBy === adminSeedUser.name) {
    return adminSeedUser.id;
  }

  if (entry.uploadedBy === 'Ryan Patel') {
    return 'user-demo';
  }

  return `user-${crypto.randomUUID()}`;
};

const formatBytes = (size: number) => {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const normalizeFile = (entry: Partial<AppFile> & Record<string, unknown>): AppFile => {
  const sizeLabel = String(entry.sizeLabel ?? '').trim();
  const sizeBytes = Number.isFinite(Number(entry.sizeBytes)) && Number(entry.sizeBytes) > 0
    ? Number(entry.sizeBytes)
    : parseSizeLabel(sizeLabel);
  const uploaderRole = inferRoleFromFile(entry);
  const uploaderId = inferUploaderId(entry);
  const uploadedBy = String(entry.uploadedBy ?? entry.uploaderName ?? '').trim() || (uploaderRole === 'admin' ? adminSeedUser.name : 'Ryan Patel');
  const sourceType: FileSourceType =
    entry.sourceType === 'admin_upload' || entry.sourceType === 'student_upload' || entry.sourceType === 'faculty_upload' || entry.sourceType === 'senior_upload'
      ? entry.sourceType
      : `${uploaderRole}_upload` as FileSourceType;
  const rawVerifiedById = typeof entry.verifiedById === 'string' ? entry.verifiedById : null;
  const rawVerifiedByName = typeof entry.verifiedByName === 'string' ? entry.verifiedByName : null;
  const verificationStatus = normalizeVerificationStatus(entry.verificationStatus, uploaderRole, rawVerifiedById, rawVerifiedByName);
  const verifiedById = rawVerifiedById ?? (verificationStatus !== 'unverified' && uploaderRole === 'admin' ? uploaderId : null);
  const verifiedByName = rawVerifiedByName ?? (verificationStatus !== 'unverified' && uploaderRole === 'admin' ? uploadedBy : null);
  const downloadCount = Number(entry.downloadCount ?? 0);
  const likeCount = Number(entry.likeCount ?? 0);
  const reviewCount = Number(entry.reviewCount ?? 0);
  const reportCount = Number(entry.reportCount ?? 0);
  const ratingTotal = Number(entry.ratingTotal ?? 0);
  const ratingCount = Number(entry.ratingCount ?? 0);
  const averageRating = ratingCount > 0 ? ratingTotal / ratingCount : Number(entry.averageRating ?? 0);

  const baseFile = {
    id: String(entry.id ?? `file-${crypto.randomUUID()}`),
    title: String(entry.title ?? '').trim(),
    description: String(entry.description ?? '').trim(),
    category: String(entry.category ?? '').trim(),
    fileName: String(entry.fileName ?? '').trim(),
    sizeLabel: sizeLabel || formatBytes(sizeBytes),
    uploadDate: String(entry.uploadDate ?? new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })),
    sizeBytes,
    uploaderId,
    uploaderRole,
    sourceType,
    verificationStatus,
    verifiedById,
    verifiedByName,
    verifiedAt: typeof entry.verifiedAt === 'string' ? entry.verifiedAt : null,
    uploadedBy,
    downloadUrl: String(entry.downloadUrl ?? '').trim(),
    downloadCount,
    likeCount,
    reviewCount,
    reportCount,
    ratingTotal,
    ratingCount,
    averageRating,
    qualityScore: Number(entry.qualityScore ?? 0),
    trustScore: Number(entry.trustScore ?? 0),
    recommendationScore: Number(entry.recommendationScore ?? 0),
    examScore: Number(entry.examScore ?? 0),
    nightScore: Number(entry.nightScore ?? 0),
    isAdminPick: Boolean(entry.isAdminPick)
  } satisfies AppFile;

  const metrics = calculateFileMetrics(baseFile);
  return {
    ...baseFile,
    ...metrics
  };
};

const normalizeFiles = (files: Array<Partial<AppFile> & Record<string, unknown>>) => files.map((file) => normalizeFile(file));

const getCurrentUser = () => {
  const sessionId = localStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    return null;
  }

  const users = readJson<StoredUser[]>(USERS_KEY, seedUsers);
  const user = users.find((entry) => entry.id === sessionId);
  return user ? toUser(user) : null;
};

const ensureSeedData = () => {
  const users = readJson<StoredUser[]>(USERS_KEY, seedUsers);
  const existingAdmin = users.find(
    (entry) => entry.id === adminSeedUser.id || entry.email === adminSeedUser.email
  );

  const mergedAdmin: StoredUser = existingAdmin
    ? {
        ...existingAdmin,
        id: adminSeedUser.id,
        email: adminSeedUser.email,
        password: adminSeedUser.password,
        role: 'admin'
      }
    : adminSeedUser;

  const demoSeed = seedUsers.find((entry) => entry.id === 'user-demo') ?? seedUsers[1];
  const existingDemo = users.find((entry) => entry.id === demoSeed.id || entry.email === demoSeed.email);
  const mergedDemo: StoredUser = existingDemo
    ? {
        ...existingDemo,
        id: demoSeed.id,
        email: demoSeed.email,
        password: demoSeed.password,
        role: 'user'
      }
    : demoSeed;

  const otherUsers = users.filter(
    (entry) => entry.id !== adminSeedUser.id && entry.email !== adminSeedUser.email && entry.id !== demoSeed.id && entry.email !== demoSeed.email
  );
  writeJson(USERS_KEY, [mergedAdmin, mergedDemo, ...otherUsers]);

  const existingFiles = normalizeFiles(readJson<Array<Partial<AppFile> & Record<string, unknown>>>(FILES_KEY, seedFiles));
  const fileById = new Map(existingFiles.map((file) => [file.id, file]));
  const seedFileIds = new Set(seedFiles.map((file) => file.id));
  const mergedSeedFiles = seedFiles.map((seedFile) => normalizeFile({ ...seedFile, ...fileById.get(seedFile.id) }));
  const extraFiles = existingFiles.filter((file) => !seedFileIds.has(file.id));
  const nextFiles = sortByRecommendation([...mergedSeedFiles, ...extraFiles]);
  writeJson(FILES_KEY, nextFiles);

  readJson<ContactForm[]>(CONTACT_KEY, []);
};

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Unable to read file.'));
    reader.readAsDataURL(file);
  });

const updateStoredFiles = (updater: (files: AppFile[]) => AppFile[]) => {
  const files = normalizeFiles(readJson<Array<Partial<AppFile> & Record<string, unknown>>>(FILES_KEY, seedFiles));
  const nextFiles = sortByRecommendation(updater(files).map((file) => normalizeFile(file)));
  writeJson(FILES_KEY, nextFiles);
  return nextFiles;
};

const getSessionUserOrThrow = () => {
  const user = getCurrentUser();
  if (!user) {
    throw new Error('Login required.');
  }
  return user;
};

const getAdminUserOrThrow = () => {
  const user = getSessionUserOrThrow();
  if (user.role !== 'admin') {
    throw new Error('Only admins can perform this action.');
  }
  return user;
};

export const api = {
  init() {
    ensureSeedData();
  },

  async getSession() {
    ensureSeedData();
    await wait();
    const sessionId = localStorage.getItem(SESSION_KEY);
    if (!sessionId) return null;
    const users = readJson<StoredUser[]>(USERS_KEY, seedUsers);
    const user = users.find((entry) => entry.id === sessionId);
    return user ? toUser(user) : null;
  },

  async login({ email, password }: Credentials) {
    ensureSeedData();
    await wait();
    const users = readJson<StoredUser[]>(USERS_KEY, seedUsers);
    const user = users.find(
      (entry) => entry.email.toLowerCase() === email.toLowerCase() && entry.password === password
    );
    if (!user) {
      throw new Error('Invalid email or password.');
    }
    localStorage.setItem(SESSION_KEY, user.id);
    return toUser(user);
  },

  async register(payload: RegisterPayload) {
    ensureSeedData();
    await wait();
    const users = readJson<StoredUser[]>(USERS_KEY, seedUsers);
    const exists = users.some((entry) => entry.email.toLowerCase() === payload.email.toLowerCase());
    if (exists) {
      throw new Error('An account with that email already exists.');
    }

    const newUser: StoredUser = {
      id: `user-${crypto.randomUUID()}`,
      name: payload.name,
      email: payload.email,
      password: payload.password,
      role: 'user',
      education: payload.education,
      hobbies: payload.hobbies
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      bio: payload.bio
    };

    const nextUsers = [...users, newUser];
    writeJson(USERS_KEY, nextUsers);
    localStorage.setItem(SESSION_KEY, newUser.id);
    return toUser(newUser);
  },

  async logout() {
    await wait(100);
    localStorage.removeItem(SESSION_KEY);
  },

  async updateProfile(userId: string, updates: Partial<User>) {
    ensureSeedData();
    await wait();
    const users = readJson<StoredUser[]>(USERS_KEY, seedUsers);
    const currentUser = users.find((entry) => entry.id === userId);
    const previousName = currentUser?.name;
    const nextUsers = users.map((entry) =>
      entry.id === userId
        ? {
            ...entry,
            ...updates
          }
        : entry
    );
    writeJson(USERS_KEY, nextUsers);

    if (previousName && updates.name && updates.name !== previousName) {
      const files = normalizeFiles(readJson<Array<Partial<AppFile> & Record<string, unknown>>>(FILES_KEY, seedFiles));
      const nextFiles = files.map((entry) =>
        entry.uploaderId === userId
          ? { ...entry, uploadedBy: updates.name as string }
          : entry.verifiedById === userId
            ? { ...entry, verifiedByName: updates.name as string }
            : entry
      );
      writeJson(FILES_KEY, sortByRecommendation(nextFiles));
    }

    const updated = nextUsers.find((entry) => entry.id === userId);
    if (!updated) {
      throw new Error('User not found.');
    }
    return toUser(updated);
  },

  async uploadProfilePhoto(userId: string, file: File) {
    const avatar = await readFileAsDataUrl(file);
    return this.updateProfile(userId, { avatar });
  },

  async getFiles() {
    ensureSeedData();
    await wait();
    const files = normalizeFiles(readJson<Array<Partial<AppFile> & Record<string, unknown>>>(FILES_KEY, seedFiles));
    return sortByRecommendation(files);
  },

  async uploadFile(user: User, payload: UploadPayload) {
    ensureSeedData();
    await wait();
    const downloadUrl = await readFileAsDataUrl(payload.file);
    const uploaderRole: UploaderRole = user.role === 'admin' ? 'admin' : 'student';
    const now = new Date();
    const file: AppFile = normalizeFile({
      id: `file-${crypto.randomUUID()}`,
      title: payload.title,
      description: payload.description,
      category: payload.category,
      fileName: payload.file.name,
      sizeLabel: formatBytes(payload.file.size),
      uploadDate: now.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      }),
      sizeBytes: payload.file.size,
      uploaderId: user.id,
      uploaderRole,
      sourceType: `${uploaderRole}_upload`,
      verificationStatus: uploaderRole === 'admin' ? 'verified' : 'unverified',
      verifiedById: uploaderRole === 'admin' ? user.id : null,
      verifiedByName: uploaderRole === 'admin' ? user.name : null,
      verifiedAt: uploaderRole === 'admin' ? now.toISOString() : null,
      uploadedBy: user.name,
      downloadUrl,
      downloadCount: 0,
      likeCount: 0,
      reviewCount: 0,
      reportCount: 0,
      ratingTotal: 0,
      ratingCount: 0,
      averageRating: 0,
      qualityScore: 0,
      trustScore: 0,
      recommendationScore: 0,
      examScore: 0,
      nightScore: 0,
      isAdminPick: uploaderRole === 'admin'
    });

    const nextFiles = updateStoredFiles((files) => [file, ...files]);
    return nextFiles;
  },

  async deleteFile(user: User, fileId: string) {
    ensureSeedData();
    await wait();
    if (user.role !== 'admin') {
      throw new Error('Only admins can delete files.');
    }

    const files = normalizeFiles(readJson<Array<Partial<AppFile> & Record<string, unknown>>>(FILES_KEY, seedFiles));
    const nextFiles = files.filter((entry) => entry.id !== fileId);
    writeJson(FILES_KEY, sortByRecommendation(nextFiles));
    return sortByRecommendation(nextFiles);
  },

  async recordFileAction(fileId: string, action: FileAction, rating = 0) {
    ensureSeedData();
    await wait(150);
    getSessionUserOrThrow();

    const nextFiles = updateStoredFiles((files) =>
      files.map((entry) => {
        if (entry.id !== fileId) {
          return entry;
        }

        const next = { ...entry };
        if (action === 'download') next.downloadCount += 1;
        if (action === 'like') next.likeCount += 1;
        if (action === 'report') next.reportCount += 1;
        if (action === 'review') {
          const clampedRating = Math.min(5, Math.max(1, Math.round(rating || 0)));
          next.reviewCount += 1;
          next.ratingCount += 1;
          next.ratingTotal += clampedRating;
          next.averageRating = next.ratingCount > 0 ? next.ratingTotal / next.ratingCount : 0;
        }

        const metrics = calculateFileMetrics(next);
        return {
          ...next,
          ...metrics
        };
      })
    );

    return nextFiles;
  },

  async updateFileVerification(fileId: string, status: FileVerificationStatus) {
    ensureSeedData();
    await wait(150);
    const verifier = getAdminUserOrThrow();
    const now = new Date();

    const nextFiles = updateStoredFiles((files) =>
      files.map((entry) => {
        if (entry.id !== fileId) {
          return entry;
        }

        const next = {
          ...entry,
          verificationStatus: status,
          verifiedById: status === 'unverified' ? null : verifier.id,
          verifiedByName: status === 'unverified' ? null : verifier.name,
          verifiedAt: status === 'unverified' ? null : now.toISOString()
        };
        const metrics = calculateFileMetrics(next);
        return {
          ...next,
          ...metrics
        };
      })
    );

    return nextFiles;
  },

  async saveContactMessage(payload: ContactForm) {
    ensureSeedData();
    await wait();
    const messages = readJson<ContactForm[]>(CONTACT_KEY, []);
    writeJson(CONTACT_KEY, [payload, ...messages]);
  }
};





