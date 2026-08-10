import { useEffect, useState } from 'react';
import type { AppFile, FileAction, FileVerificationStatus, User } from '../types';
import {
  authRoleLabel,
  buildFileBadges,
  fileScoreBand,
  fileSmartSummary,
  formatSmartScore,
  qualitySnapshot,
  sourceLabelFromType,
  trustTierLabel,
  uploaderSourceCopy,
  verificationLabelForFile
} from '../utils/fileInsights';

type FileDetailModalProps = {
  file: AppFile | null;
  currentUser: User | null;
  busy: boolean;
  onClose: () => void;
  onAction: (fileId: string, action: FileAction, rating?: number) => Promise<void>;
  onVerifyFile: (fileId: string, status: FileVerificationStatus) => Promise<void>;
};

const verificationActions: Array<{ label: string; status: FileVerificationStatus; className: string }> = [
  { label: 'Verify', status: 'verified', className: 'btn btn-success btn-sm' },
  { label: 'Recommend', status: 'recommended', className: 'btn btn-outline-success btn-sm' },
  { label: 'Review', status: 'reviewed', className: 'btn btn-outline-secondary btn-sm' },
  { label: 'Clear', status: 'unverified', className: 'btn btn-outline-dark btn-sm' }
];

export const FileDetailModal = ({ file, currentUser, busy, onClose, onAction, onVerifyFile }: FileDetailModalProps) => {
  const [rating, setRating] = useState(5);

  useEffect(() => {
    if (!file) return;
    setRating(Math.max(1, Math.min(5, Math.round(file.averageRating || 4))));
  }, [file]);

  if (!file) {
    return null;
  }

  const badges = buildFileBadges(file);
  const snapshot = qualitySnapshot(file);
  const canModerate = currentUser?.role === 'admin';
  const sourceSummary = fileSmartSummary(file);

  return (
    <div className="file-modal" role="dialog" aria-modal="true" aria-labelledby={`file-modal-${file.id}`}>
      <button className="file-modal__backdrop" type="button" aria-label="Close file details" onClick={onClose} />
      <div className="file-modal__card">
        <div className="file-modal__header">
          <div>
            <span className="section-title__eyebrow">File detail</span>
            <h3 id={`file-modal-${file.id}`}>{file.title}</h3>
            <p>{file.description}</p>
          </div>
          <button className="btn btn-outline-dark btn-sm" type="button" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="file-modal__badges">
          {badges.map((badge) => (
            <span key={badge} className="file-badge file-badge--detail">
              {badge}
            </span>
          ))}
        </div>

        <div className="file-modal__grid">
          <div className="file-modal__panel file-modal__panel--source">
            <h4>Source</h4>
            <p>{uploaderSourceCopy(file)}</p>
            <p>{sourceLabelFromType(file.sourceType)}</p>
            <p>Uploader ID: {file.uploaderId}</p>
            <p>Visible as: {currentUser ? authRoleLabel(currentUser.role) : 'Guest'}</p>
            <p>{sourceSummary}</p>
            {file.verifiedByName ? <p>Verified by: {file.verifiedByName}</p> : null}
            {file.verifiedAt ? <p>Verified at: {new Date(file.verifiedAt).toLocaleString()}</p> : null}
          </div>

          <div className="file-modal__panel">
            <h4>Smart signals</h4>
            <div className="file-meters">
              <div>
                <span>Trust</span>
                <strong>{snapshot.trust}</strong>
                <div className={`file-meter ${fileScoreBand(file.trustScore)}`}>
                  <span style={{ width: `${Math.min(100, Math.max(0, file.trustScore))}%` }} />
                </div>
              </div>
              <div>
                <span>Quality</span>
                <strong>{snapshot.quality}</strong>
                <div className={`file-meter ${fileScoreBand(file.qualityScore)}`}>
                  <span style={{ width: `${Math.min(100, Math.max(0, file.qualityScore))}%` }} />
                </div>
              </div>
              <div>
                <span>Recommendation</span>
                <strong>{snapshot.recommendation}</strong>
                <div className={`file-meter ${fileScoreBand(file.recommendationScore)}`}>
                  <span style={{ width: `${Math.min(100, Math.max(0, file.recommendationScore))}%` }} />
                </div>
              </div>
            </div>
            <div className="file-modal__mini-grid">
              <div>
                <span>Exam ready</span>
                <strong>{snapshot.exam}</strong>
              </div>
              <div>
                <span>Night pack</span>
                <strong>{snapshot.night}</strong>
              </div>
              <div>
                <span>Trust tier</span>
                <strong>{trustTierLabel(file.trustScore)}</strong>
              </div>
              <div>
                <span>Verification</span>
                <strong>{verificationLabelForFile(file)}</strong>
              </div>
            </div>
          </div>

          <div className="file-modal__panel file-modal__panel--meta">
            <h4>File info</h4>
            <p>Category: {file.category}</p>
            <p>File name: {file.fileName}</p>
            <p>Uploaded: {file.uploadDate}</p>
            <p>Size: {file.sizeLabel}</p>
            <p>Downloads: {file.downloadCount}</p>
            <p>Helpful votes: {file.likeCount}</p>
            <p>Reviews: {file.reviewCount}</p>
            <p>Reports: {file.reportCount}</p>
            <p>Average rating: {file.averageRating ? file.averageRating.toFixed(1) : '0.0'}</p>
          </div>
        </div>

        <div className="file-modal__actions">
          <a
            className="btn btn-success"
            href={file.downloadUrl}
            download={file.fileName}
            onClick={() => {
              void onAction(file.id, 'download');
            }}
          >
            Download
          </a>
          <button className="btn btn-outline-success" type="button" disabled={busy} onClick={() => void onAction(file.id, 'like')}>
            Helpful
          </button>
          <button className="btn btn-outline-danger" type="button" disabled={busy} onClick={() => void onAction(file.id, 'report')}>
            Report
          </button>
        </div>

        <form
          className="file-modal__review"
          onSubmit={(event) => {
            event.preventDefault();
            void onAction(file.id, 'review', rating);
          }}
        >
          <label className="form-label">Quick review</label>
          <div className="file-modal__review-row">
            <select className="form-select" value={rating} onChange={(event) => setRating(Number(event.target.value))}>
              <option value={1}>1</option>
              <option value={2}>2</option>
              <option value={3}>3</option>
              <option value={4}>4</option>
              <option value={5}>5</option>
            </select>
            <button className="btn btn-dark" type="submit" disabled={busy}>
              Submit review
            </button>
          </div>
        </form>

        {canModerate ? (
          <div className="file-modal__moderation">
            <div className="file-modal__moderation-header">
              <h4>Admin verification</h4>
              <p>Mark student uploads as verified, recommended, or reviewed.</p>
            </div>
            <div className="file-modal__moderation-actions">
              {verificationActions.map((action) => (
                <button
                  key={action.status}
                  className={action.className}
                  disabled={busy}
                  type="button"
                  onClick={() => void onVerifyFile(file.id, action.status)}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

