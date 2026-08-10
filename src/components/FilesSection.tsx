import React, { useDeferredValue, useMemo, useState } from 'react';
import type { AppFile, FileAction, FileSourceType, FileVerificationStatus, UploadPayload, User } from '../types';
import {
  buildFileBadges,
  fileScoreBand,
  formatSmartScore,
  qualitySnapshot,
  smartModeLabel,
  sortByAdminPicks,
  sortByExamReadiness,
  sortByNightStudyPack,
  sortByRecommendation,
  sortByStudentUploads,
  sourceBadgeTone,
  sourceFilterLabel,
  sourceLabelFromRole,
  sourceLabelForFilter,
  trimText,
  uploaderSourceCopy,
  authRoleLabel,
  sourceLabelFromType,
  trustTierLabel,
  qualityTierLabel,
  FileSourceFilter,
  FileSmartMode
} from '../utils/fileInsights';
import { FileDetailModal } from './FileDetailModal';
import { SectionTitle } from './SectionTitle';

type FilesSectionProps = {
  currentUser: User | null;
  files: AppFile[];
  busy: boolean;
  onUpload: (payload: UploadPayload) => Promise<void>;
  onDelete: (fileId: string) => Promise<void>;
  onFileAction: (fileId: string, action: FileAction, rating?: number) => Promise<void>;
  onVerifyFile: (fileId: string, status: FileVerificationStatus) => Promise<void>;
};

type FileCardProps = {
  file: AppFile;
  busy: boolean;
  compact?: boolean;
  canDelete: boolean;
  onOpen: (fileId: string) => void;
  onDownload: (fileId: string) => void;
  onDelete: (fileId: string) => void;
};

const sourceFilters: Array<{ value: FileSourceFilter; label: string }> = [
  { value: 'all', label: 'All Uploads' },
  { value: 'admin', label: 'Admin Uploads' },
  { value: 'student', label: 'Student Uploads' }
];

const smartModes: Array<{ value: FileSmartMode; label: string }> = [
  { value: 'exam', label: 'Exam Readiness' },
  { value: 'night', label: 'Last Night Study Pack' }
];

const FileCard = ({ file, busy, compact = false, canDelete, onOpen, onDownload, onDelete }: FileCardProps) => {
  const badges = buildFileBadges(file);
  const metrics = qualitySnapshot(file);

  return (
    <article className={`file-card reveal ${compact ? 'file-card--compact' : ''}`}>
      <div className="file-card__meta">
        <span>{file.category}</span>
        <strong>{file.sizeLabel}</strong>
      </div>

      <div className="file-card__source-row">
        <span className={`file-badge ${sourceBadgeTone(file)}`}>{sourceLabelFromRole(file.uploaderRole)}</span>
        <span className="file-card__source-copy">{uploaderSourceCopy(file)}</span>
      </div>

      <h3>{file.title}</h3>
      <p>{compact ? trimText(file.description, 94) : file.description}</p>

      <div className="file-card__badges">
        {badges.slice(0, compact ? 2 : 3).map((badge) => (
          <span key={badge} className="file-badge">
            {badge}
          </span>
        ))}
      </div>

      {compact ? (
        <div className="file-card__compact-stats">
          <div>
            <span>Trust</span>
            <strong>{metrics.trust}</strong>
          </div>
          <div>
            <span>Quality</span>
            <strong>{metrics.quality}</strong>
          </div>
          <div>
            <span>Tier</span>
            <strong>{trustTierLabel(file.trustScore)}</strong>
          </div>
        </div>
      ) : (
        <ul className="file-card__details">
          <li>{file.fileName}</li>
          <li>{file.uploadDate}</li>
          <li>{file.uploadedBy}</li>
          <li>{sourceLabelFromType(file.sourceType)}</li>
          <li>{qualityTierLabel(file.qualityScore)}</li>
        </ul>
      )}

      <div className="file-card__actions">
        <a
          className="btn btn-success btn-sm"
          href={file.downloadUrl}
          download={file.fileName}
          onClick={() => {
            void onDownload(file.id);
          }}
        >
          Download
        </a>
        <button className="btn btn-outline-success btn-sm" disabled={busy} type="button" onClick={() => onOpen(file.id)}>
          Details
        </button>
        {canDelete && !compact ? (
          <button className="btn btn-outline-danger btn-sm" disabled={busy} type="button" onClick={() => onDelete(file.id)}>
            Delete
          </button>
        ) : null}
      </div>
    </article>
  );
};

export const FilesSection = ({ currentUser, files, busy, onUpload, onDelete, onFileAction, onVerifyFile }: FilesSectionProps) => {
  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<FileSourceFilter>('all');
  const [smartMode, setSmartMode] = useState<FileSmartMode>('exam');
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    file: null as File | null
  });
  const [error, setError] = useState('');
  const deferredQuery = useDeferredValue(query);

  const visibleFiles = useMemo(() => {
    const normalizedQuery = deferredQuery.trim().toLowerCase();
    const nextFiles = files.filter((file) => {
      if (sourceFilter === 'admin' && file.uploaderRole !== 'admin') {
        return false;
      }

      if (sourceFilter === 'student' && file.uploaderRole !== 'student') {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      return [
        file.title,
        file.description,
        file.category,
        file.uploadedBy,
        file.fileName,
        file.uploaderRole,
        file.sourceType,
        file.verificationStatus,
        file.uploadDate
      ]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery);
    });

    return nextFiles;
  }, [deferredQuery, files, sourceFilter]);

  const recommendedFiles = useMemo(() => sortByRecommendation(files).slice(0, 3), [files]);
  const adminPicks = useMemo(() => sortByAdminPicks(files).slice(0, 4), [files]);
  const studentUploads = useMemo(() => sortByStudentUploads(files).slice(0, 4), [files]);
  const smartFiles = useMemo(
    () => (smartMode === 'exam' ? sortByExamReadiness(files).slice(0, 4) : sortByNightStudyPack(files).slice(0, 4)),
    [files, smartMode]
  );
  const selectedFile = selectedFileId ? files.find((file) => file.id === selectedFileId) ?? null : null;

  const uploadTitle = currentUser?.role === 'admin' ? 'Admin upload dashboard' : 'Student upload dashboard';
  const uploadCopy =
    currentUser?.role === 'admin'
      ? 'Upload new content directly into the shared library.'
      : 'Share notes, question papers, and revision packs with classmates.';

  const submitUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.file) {
      setError('Choose a file before uploading.');
      return;
    }

    try {
      setError('');
      await onUpload({
        title: form.title,
        description: form.description,
        category: form.category,
        file: form.file
      });
      setForm({
        title: '',
        description: '',
        category: '',
        file: null
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  return (
    <section id="files" className="section-shell">
      <div className="container">
        <SectionTitle
          eyebrow="Files"
          title="File management"
          description="Search files, filter by source, and surface the best student and admin uploads with smarter ranking."
        />

        <div className="files-toolbar reveal">
          <div className="files-toolbar__left">
            <input
              className="form-control"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search files, categories, uploader, or source"
            />
            <div className="files-toolbar__filters" role="tablist" aria-label="Upload source filter">
              {sourceFilters.map((filter) => (
                <button
                  key={filter.value}
                  className={sourceFilter === filter.value ? 'active' : ''}
                  type="button"
                  onClick={() => setSourceFilter(filter.value)}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>
          <div className="files-toolbar__right">
            <span>{visibleFiles.length} results</span>
            <small>{sourceLabelForFilter(sourceFilter)}</small>
          </div>
        </div>

        {currentUser ? (
          <div className="upload-panel reveal reveal-delay">
            <div className="upload-panel__header">
              <div>
                <span className="section-title__eyebrow">{authRoleLabel(currentUser.role)}</span>
                <h3>{uploadTitle}</h3>
                <p>{uploadCopy}</p>
              </div>
              <div className="upload-panel__role-chip">{sourceLabelFromRole(currentUser.role === 'admin' ? 'admin' : 'student')}</div>
            </div>
            {error ? <div className="alert alert-danger py-2">{error}</div> : null}
            <form className="row g-3" onSubmit={submitUpload}>
              <div className="col-md-4">
                <input
                  className="form-control"
                  placeholder="Title"
                  value={form.title}
                  onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                  required
                />
              </div>
              <div className="col-md-4">
                <input
                  className="form-control"
                  placeholder="Category"
                  value={form.category}
                  onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
                  required
                />
              </div>
              <div className="col-md-4">
                <input
                  className="form-control"
                  type="file"
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      file: event.target.files?.[0] ?? null
                    }))
                  }
                  required
                />
              </div>
              <div className="col-12">
                <textarea
                  className="form-control"
                  rows={2}
                  placeholder="Description"
                  value={form.description}
                  onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                  required
                />
              </div>
              <div className="col-12">
                <button className="btn btn-success" disabled={busy} type="submit">
                  {busy ? 'Saving...' : 'Upload file'}
                </button>
              </div>
            </form>
          </div>
        ) : null}

        <div className="smart-rail reveal">
          <div className="smart-rail__header">
            <div>
              <span className="section-title__eyebrow">Recommended</span>
              <h3>Best file recommendation</h3>
            </div>
            <p>Role matters a little. Quality, trust, and engagement matter most.</p>
          </div>
          <div className="row g-4">
            {recommendedFiles.map((file) => (
              <div className="col-md-6 col-lg-4" key={file.id}>
                <FileCard
                  file={file}
                  busy={busy}
                  compact
                  canDelete={Boolean(currentUser && currentUser.role === 'admin')}
                  onOpen={setSelectedFileId}
                  onDownload={(fileId) => void onFileAction(fileId, 'download')}
                  onDelete={onDelete}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="smart-rail reveal reveal-delay">
          <div className="smart-rail__header">
            <div>
              <span className="section-title__eyebrow">Smart Picks</span>
              <h3>Admin Picks</h3>
            </div>
            <p>Prioritized for admin uploads and student files that an admin verified or recommended.</p>
          </div>
          <div className="row g-4">
            {adminPicks.map((file) => (
              <div className="col-md-6 col-lg-3" key={file.id}>
                <FileCard
                  file={file}
                  busy={busy}
                  compact
                  canDelete={Boolean(currentUser && currentUser.role === 'admin')}
                  onOpen={setSelectedFileId}
                  onDownload={(fileId) => void onFileAction(fileId, 'download')}
                  onDelete={onDelete}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="smart-rail reveal">
          <div className="smart-rail__header">
            <div>
              <span className="section-title__eyebrow">Student spotlight</span>
              <h3>Top Student Uploads</h3>
            </div>
            <p>High-performing student uploads with strong trust and engagement scores.</p>
          </div>
          <div className="row g-4">
            {studentUploads.map((file) => (
              <div className="col-md-6 col-lg-3" key={file.id}>
                <FileCard
                  file={file}
                  busy={busy}
                  compact
                  canDelete={Boolean(currentUser && currentUser.role === 'admin')}
                  onOpen={setSelectedFileId}
                  onDownload={(fileId) => void onFileAction(fileId, 'download')}
                  onDelete={onDelete}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="smart-rail reveal reveal-delay">
          <div className="smart-rail__header smart-rail__header--tabs">
            <div>
              <span className="section-title__eyebrow">Study mode</span>
              <h3>{smartModeLabel(smartMode)}</h3>
            </div>
            <div className="files-mode-tabs">
              {smartModes.map((mode) => (
                <button
                  key={mode.value}
                  className={smartMode === mode.value ? 'active' : ''}
                  type="button"
                  onClick={() => setSmartMode(mode.value)}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>
          <div className="row g-4">
            {smartFiles.map((file) => (
              <div className="col-md-6 col-lg-3" key={file.id}>
                <FileCard
                  file={file}
                  busy={busy}
                  compact
                  canDelete={Boolean(currentUser && currentUser.role === 'admin')}
                  onOpen={setSelectedFileId}
                  onDownload={(fileId) => void onFileAction(fileId, 'download')}
                  onDelete={onDelete}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="row g-4 mt-1">
          {visibleFiles.map((entry, index) => (
            <div className="col-md-6 col-xl-4" key={entry.id}>
              <article className={`file-card reveal reveal-step-${(index % 3) + 1}`}>
                <div className="file-card__meta">
                  <span>{entry.category}</span>
                  <strong>{entry.sizeLabel}</strong>
                </div>
                <div className="file-card__source-row">
                  <span className={`file-badge ${sourceBadgeTone(entry)}`}>{sourceLabelFromRole(entry.uploaderRole)}</span>
                  <span className="file-card__source-copy">{uploaderSourceCopy(entry)}</span>
                </div>
                <h3>{entry.title}</h3>
                <p>{entry.description}</p>
                <div className="file-card__badges">
                  {buildFileBadges(entry).map((badge) => (
                    <span key={badge} className="file-badge">
                      {badge}
                    </span>
                  ))}
                </div>
                <ul className="file-card__details">
                  <li>{entry.fileName}</li>
                  <li>{entry.uploadDate}</li>
                  <li>{entry.uploadedBy}</li>
                  <li>{sourceLabelFromType(entry.sourceType)}</li>
                </ul>
                <div className="file-card__metrics-row">
                  <span>Trust {formatSmartScore(entry.trustScore)}</span>
                  <span>Quality {formatSmartScore(entry.qualityScore)}</span>
                  <span>{qualityTierLabel(entry.qualityScore)}</span>
                </div>
                <div className="file-card__actions">
                  <a
                    className="btn btn-success btn-sm"
                    href={entry.downloadUrl}
                    download={entry.fileName}
                    onClick={() => {
                      void onFileAction(entry.id, 'download');
                    }}
                  >
                    Download
                  </a>
                  <button className="btn btn-outline-success btn-sm" disabled={busy} type="button" onClick={() => setSelectedFileId(entry.id)}>
                    Details
                  </button>
                  {currentUser?.role === 'admin' ? (
                    <button
                      className="btn btn-outline-danger btn-sm"
                      disabled={busy}
                      onClick={() => onDelete(entry.id)}
                      type="button"
                    >
                      Delete
                    </button>
                  ) : null}
                </div>
              </article>
            </div>
          ))}
        </div>
      </div>

      <FileDetailModal
        file={selectedFile}
        currentUser={currentUser}
        busy={busy}
        onClose={() => setSelectedFileId(null)}
        onAction={onFileAction}
        onVerifyFile={onVerifyFile}
      />
    </section>
  );
};
