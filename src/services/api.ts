import { api as localApi } from './mockApi';
import type {
  AppFile,
  ContactForm,
  Credentials,
  FileAction,
  FileVerificationStatus,
  RegisterPayload,
  UploadPayload,
  User
} from '../types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');
const SESSION_KEY = 'secure-portal-session';

class BackendUnavailableError extends Error {
  constructor(message = 'Backend is unavailable.') {
    super(message);
    this.name = 'BackendUnavailableError';
  }
}

class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type SessionResponse = {
  user: User | null;
  sessionId?: string;
};

type AuthResponse = {
  user: User;
  sessionId: string;
};

type FilesResponse = {
  files: AppFile[];
};

type ProfileResponse = {
  user: User;
  sessionId?: string;
};

let backendMode: 'unknown' | 'online' | 'offline' = 'unknown';
let lastBackendProbe = 0;
const backendProbeIntervalMs = 5000;

const apiUrl = (path: string) => `${API_BASE}${path}`;

const getSessionToken = () => localStorage.getItem(SESSION_KEY);

const setSessionToken = (sessionId: string | null) => {
  if (!sessionId) {
    localStorage.removeItem(SESSION_KEY);
    return;
  }

  localStorage.setItem(SESSION_KEY, sessionId);
};

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Unable to read file.'));
    reader.readAsDataURL(file);
  });

const probeBackend = async () => {
  const now = Date.now();
  if (backendMode === 'online' && now - lastBackendProbe < backendProbeIntervalMs) {
    return true;
  }

  if (backendMode === 'offline' && now - lastBackendProbe < backendProbeIntervalMs) {
    return false;
  }

  lastBackendProbe = now;

  try {
    const response = await fetch(apiUrl('/health'));
    backendMode = response.ok ? 'online' : 'offline';
  } catch {
    backendMode = 'offline';
  }

  return backendMode === 'online';
};

const requestJson = async <T,>(path: string, options: RequestInit = {}): Promise<T> => {
  try {
    const headers = new Headers(options.headers ?? {});
    if (options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(apiUrl(path), {
      ...options,
      headers: {
        ...Object.fromEntries(headers.entries()),
        ...(getSessionToken() ? { 'X-Session-Id': getSessionToken() as string } : {})
      }
    });

    const text = await response.text();
    let payload: unknown = undefined;
    if (text) {
      try {
        payload = JSON.parse(text) as unknown;
      } catch {
        payload = text;
      }
    }

    if (!response.ok) {
      const message =
        payload && typeof payload === 'object' && 'error' in payload
          ? String((payload as { error: string }).error)
          : typeof payload === 'string' && payload.trim()
            ? payload
            : `Request failed with status ${response.status}.`;

      if (response.status >= 500) {
        throw new BackendUnavailableError(message);
      }

      throw new ApiError(response.status, message);
    }

    return payload as T;
  } catch (error) {
    if (error instanceof ApiError || error instanceof BackendUnavailableError) {
      throw error;
    }

    throw new BackendUnavailableError(
      error instanceof Error ? error.message : 'Backend is unavailable.'
    );
  }
};

const withBackendFallback = async <T,>(
  remoteTask: () => Promise<T>,
  localTask: () => Promise<T>
) => {
  if (await probeBackend()) {
    try {
      return await remoteTask();
    } catch (error) {
      if (error instanceof BackendUnavailableError) {
        backendMode = 'offline';
        return localTask();
      }

      throw error;
    }
  }

  return localTask();
};

const remoteApi = {
  async getSession() {
    const response = await requestJson<SessionResponse>('/session', { method: 'GET' });
    if (response.sessionId) {
      setSessionToken(response.sessionId);
    } else if (!response.user) {
      setSessionToken(null);
    }
    return response.user;
  },

  async login(payload: Credentials) {
    const response = await requestJson<AuthResponse>('/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    setSessionToken(response.sessionId);
    return response.user;
  },

  async register(payload: RegisterPayload) {
    const response = await requestJson<AuthResponse>('/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    setSessionToken(response.sessionId);
    return response.user;
  },

  async logout() {
    await requestJson<{ ok: true }>('/logout', { method: 'POST' });
    setSessionToken(null);
  },

  async updateProfile(userId: string, updates: Partial<User>) {
    const response = await requestJson<ProfileResponse>(`/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
    if (response.sessionId) {
      setSessionToken(response.sessionId);
    }
    return response.user;
  },

  async uploadProfilePhoto(userId: string, file: File) {
    const avatar = await readFileAsDataUrl(file);
    return this.updateProfile(userId, { avatar });
  },

  async getFiles() {
    const response = await requestJson<FilesResponse>('/files', { method: 'GET' });
    return response.files;
  },

  async uploadFile(_user: User, payload: UploadPayload) {
    const downloadUrl = await readFileAsDataUrl(payload.file);
    const response = await requestJson<FilesResponse>('/files', {
      method: 'POST',
      body: JSON.stringify({
        title: payload.title,
        description: payload.description,
        category: payload.category,
        fileName: payload.file.name,
        sizeBytes: payload.file.size,
        downloadUrl
      })
    });
    return response.files;
  },

  async deleteFile(_user: User, fileId: string) {
    const response = await requestJson<FilesResponse>(`/files/${encodeURIComponent(fileId)}`, {
      method: 'DELETE'
    });
    return response.files;
  },

  async recordFileAction(fileId: string, action: FileAction, rating = 0) {
    const response = await requestJson<FilesResponse>(`/files/${encodeURIComponent(fileId)}/engagement`, {
      method: 'POST',
      body: JSON.stringify({ action, rating })
    });
    return response.files;
  },

  async updateFileVerification(fileId: string, status: FileVerificationStatus) {
    const response = await requestJson<FilesResponse>(`/files/${encodeURIComponent(fileId)}/verification`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    return response.files;
  },

  async saveContactMessage(payload: ContactForm) {
    await requestJson<{ ok: true }>('/contact', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }
};

export const api = {
  init() {
    localApi.init();
    void probeBackend();
  },

  async getSession() {
    return withBackendFallback(() => remoteApi.getSession(), () => localApi.getSession());
  },

  async login(payload: Credentials) {
    return withBackendFallback(() => remoteApi.login(payload), () => localApi.login(payload));
  },

  async register(payload: RegisterPayload) {
    return withBackendFallback(() => remoteApi.register(payload), () => localApi.register(payload));
  },

  async logout() {
    return withBackendFallback(() => remoteApi.logout(), () => localApi.logout());
  },

  async updateProfile(userId: string, updates: Partial<User>) {
    return withBackendFallback(
      () => remoteApi.updateProfile(userId, updates),
      () => localApi.updateProfile(userId, updates)
    );
  },

  async uploadProfilePhoto(userId: string, file: File) {
    return withBackendFallback(
      () => remoteApi.uploadProfilePhoto(userId, file),
      () => localApi.uploadProfilePhoto(userId, file)
    );
  },

  async getFiles() {
    return withBackendFallback(() => remoteApi.getFiles(), () => localApi.getFiles());
  },

  async uploadFile(user: User, payload: UploadPayload) {
    return withBackendFallback(
      () => remoteApi.uploadFile(user, payload),
      () => localApi.uploadFile(user, payload)
    );
  },

  async deleteFile(user: User, fileId: string) {
    return withBackendFallback(
      () => remoteApi.deleteFile(user, fileId),
      () => localApi.deleteFile(user, fileId)
    );
  },

  async recordFileAction(fileId: string, action: FileAction, rating = 0) {
    return withBackendFallback(
      () => remoteApi.recordFileAction(fileId, action, rating),
      () => localApi.recordFileAction(fileId, action, rating)
    );
  },

  async updateFileVerification(fileId: string, status: FileVerificationStatus) {
    return withBackendFallback(
      () => remoteApi.updateFileVerification(fileId, status),
      () => localApi.updateFileVerification(fileId, status)
    );
  },

  async saveContactMessage(payload: ContactForm) {
    return withBackendFallback(
      () => remoteApi.saveContactMessage(payload),
      () => localApi.saveContactMessage(payload)
    );
  }
};
