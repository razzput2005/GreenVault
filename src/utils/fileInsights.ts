import type { AppFile, FileSourceType, FileVerificationStatus, Role, UploaderRole } from '../types';

export type FileSourceFilter = 'all' | 'admin' | 'student';
export type FileSmartMode = 'exam' | 'night';

const clamp = (value: number, min = 0, max = 100) => Math.max(min, Math.min(max, value));

const roleHumanLabels: Record<UploaderRole, string> = {
  admin: 'Admin',
  student: 'Student',
  faculty: 'Faculty',
  senior: 'Senior'
};

const sourceLabels: Record<UploaderRole, string> = {
  admin: 'Admin Upload',
  student: 'Student Upload',
  faculty: 'Faculty Upload',
  senior: 'Senior Upload'
};

const sourceTypeLabels: Record<FileSourceType, string> = {
  admin_upload: 'Admin Upload',
  student_upload: 'Student Upload',
  faculty_upload: 'Faculty Upload',
  senior_upload: 'Senior Upload'
};

const verificationLabels: Record<FileVerificationStatus, string> = {
  unverified: 'Student Shared',
  reviewed: 'Reviewed by Admin',
  recommended: 'Recommended by Admin',
  verified: 'Verified by Admin'
};

const keywordWeights = {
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
} as const;

const textOfFile = (file: Pick<AppFile, 'title' | 'description' | 'category' | 'fileName'>) =>
  `${file.title} ${file.description} ${file.category} ${file.fileName}`.toLowerCase();

const weightedKeywordScore = (
  text: string,
  weights: readonly (readonly [string, number])[],
  maxScore: number
) => {
  const score = weights.reduce((total, [keyword, weight]) => (text.includes(keyword) ? total + weight : total), 0);
  return Math.min(maxScore, score);
};

const completenessScore = (file: Pick<AppFile, 'title' | 'description' | 'category' | 'fileName' | 'sizeBytes'>) => {
  let score = 0;
  if (file.title.trim()) score += 10;
  if (file.description.trim()) score += 10;
  if (file.category.trim()) score += 5;
  if (file.fileName.trim()) score += 5;
  if (file.sizeBytes > 0) score += 5;
  return Math.min(35, score);
};

const sourceQualityScore = (role: UploaderRole) => {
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

const verificationQualityScore = (status: FileVerificationStatus) => {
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

const engagementQualityScore = (file: Pick<AppFile, 'downloadCount' | 'likeCount' | 'reviewCount' | 'reportCount' | 'averageRating'>) =>
  Math.min(
    25,
    Math.max(
      0,
      file.downloadCount * 1.2 + file.likeCount * 2.1 + file.reviewCount * 1.4 + file.averageRating * 2.3 - file.reportCount * 5
    )
  );

const baseTrustScore = (role: UploaderRole) => {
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

const verificationTrustBonus = (status: FileVerificationStatus) => {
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

const sourcePriorityBonus = (role: UploaderRole) => {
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

const sizeToShortNoteScore = (sizeBytes: number) => {
  if (sizeBytes <= 12 * 1024) return 18;
  if (sizeBytes <= 20 * 1024) return 15;
  if (sizeBytes <= 32 * 1024) return 12;
  if (sizeBytes <= 48 * 1024) return 8;
  if (sizeBytes <= 96 * 1024) return 4;
  return 0;
};

const sizeToExamScore = (sizeBytes: number) => {
  if (sizeBytes <= 20 * 1024) return 10;
  if (sizeBytes <= 40 * 1024) return 8;
  if (sizeBytes <= 80 * 1024) return 5;
  return 2;
};

export const parseSizeLabel = (label: string) => {
  const value = label.trim().toUpperCase();
  const match = value.match(/^([\d.]+)\s*(B|KB|MB|GB)$/);
  if (!match) {
    return 0;
  }

  const amount = Number(match[1]);
  const unit = match[2];
  const multiplier = unit === 'GB' ? 1024 ** 3 : unit === 'MB' ? 1024 ** 2 : unit === 'KB' ? 1024 : 1;
  return Math.round(amount * multiplier);
};

export const calculateFileMetrics = (file: Pick<AppFile, 'title' | 'description' | 'category' | 'fileName' | 'sizeBytes' | 'uploaderRole' | 'verificationStatus' | 'downloadCount' | 'likeCount' | 'reviewCount' | 'reportCount' | 'averageRating'>) => {
  const text = textOfFile(file);
  const quality = clamp(
    completenessScore(file) +
      weightedKeywordScore(text, keywordWeights.quality, 20) +
      engagementQualityScore(file) +
      verificationQualityScore(file.verificationStatus) +
      sourceQualityScore(file.uploaderRole)
  );

  const trust = clamp(
    baseTrustScore(file.uploaderRole) +
      verificationTrustBonus(file.verificationStatus) +
      Math.min(18, Math.max(0, file.downloadCount * 1.1 + file.likeCount * 1.8 + file.reviewCount * 1.2 + file.averageRating * 2.2 - file.reportCount * 6)) +
      Math.round(quality * 0.12)
  );

  const recommendation = clamp(
    quality * 0.46 +
      trust * 0.34 +
      Math.min(10, file.likeCount * 0.5 + file.downloadCount * 0.35 + file.averageRating * 1.2) +
      sourcePriorityBonus(file.uploaderRole) +
      (file.verificationStatus === 'verified' ? 3 : file.verificationStatus === 'recommended' ? 2 : file.verificationStatus === 'reviewed' ? 1 : 0)
  );

  const exam = clamp(
    trust * 0.28 +
      quality * 0.22 +
      weightedKeywordScore(text, keywordWeights.exam, 20) +
      sizeToExamScore(file.sizeBytes) +
      verificationTrustBonus(file.verificationStatus) / 2 +
      sourcePriorityBonus(file.uploaderRole) * 1.5
  );

  const night = clamp(
    trust * 0.26 +
      quality * 0.18 +
      weightedKeywordScore(text, keywordWeights.night, 20) +
      sizeToShortNoteScore(file.sizeBytes) +
      sourcePriorityBonus(file.uploaderRole) * 1.5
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

export const authRoleLabel = (role: Role | null | undefined) => (role === 'admin' ? 'Administrator' : 'Student');

export const uploaderRoleHumanLabel = (role: UploaderRole) => roleHumanLabels[role];

export const sourceLabelFromRole = (role: UploaderRole) => sourceLabels[role];

export const sourceLabelFromType = (sourceType: FileSourceType) => sourceTypeLabels[sourceType];

export const verificationLabelForFile = (file: Pick<AppFile, 'uploaderRole' | 'verificationStatus' | 'verifiedByName'>) => {
  if (file.uploaderRole === 'admin' && file.verificationStatus === 'verified') {
    return 'Admin Verified';
  }

  if (file.uploaderRole === 'admin' && file.verificationStatus === 'recommended') {
    return 'Admin Recommended';
  }

  if (file.uploaderRole === 'admin' && file.verificationStatus === 'reviewed') {
    return 'Admin Reviewed';
  }

  if (file.verificationStatus === 'verified' && file.verifiedByName) {
    return `Verified by ${file.verifiedByName}`;
  }

  if (file.verificationStatus === 'recommended') {
    return 'Recommended by Admin';
  }

  if (file.verificationStatus === 'reviewed') {
    return 'Reviewed by Admin';
  }

  return verificationLabels[file.verificationStatus];
};

export const trustTierLabel = (trustScore: number) => {
  if (trustScore >= 85) return 'Highly Trusted';
  if (trustScore >= 70) return 'Trusted Source';
  if (trustScore >= 50) return 'Growing Trust';
  return 'New Source';
};

export const qualityTierLabel = (qualityScore: number) => {
  if (qualityScore >= 85) return 'Excellent Quality';
  if (qualityScore >= 70) return 'Strong Quality';
  if (qualityScore >= 50) return 'Solid Notes';
  return 'Needs More Signals';
};

export const sourceFilterLabel = (filter: FileSourceFilter) => {
  switch (filter) {
    case 'admin':
      return 'Admin Uploads';
    case 'student':
      return 'Student Uploads';
    default:
      return 'All Uploads';
  }
};

export const isAdminPick = (file: Pick<AppFile, 'uploaderRole' | 'verificationStatus' | 'isAdminPick'>) =>
  file.isAdminPick || file.uploaderRole === 'admin' || file.verificationStatus === 'recommended' || file.verificationStatus === 'verified';

export const buildFileBadges = (file: AppFile) => {
  const badges = [
    sourceLabelFromRole(file.uploaderRole),
    verificationLabelForFile(file),
    trustTierLabel(file.trustScore)
  ];

  if (file.uploaderRole === 'student' && file.verificationStatus === 'verified') {
    badges.push('Student Verified');
  }

  return [...new Set(badges)];
};

export const fileSmartSummary = (file: AppFile) => {
  if (file.uploaderRole === 'admin') {
    return 'Admin uploads start with a stronger trust baseline and are prioritized in exam and trust-driven views.';
  }

  if (file.verificationStatus === 'verified') {
    return 'This student upload has been verified by an admin and can outrank weak admin files when engagement is strong.';
  }

  if (file.verificationStatus === 'recommended') {
    return 'Admin review has boosted this student file in trust, recommendation, and exam readiness scoring.';
  }

  return 'This student upload is building trust through engagement, completeness, and content quality.';
};

const compareByScore = (a: AppFile, b: AppFile, selector: (file: AppFile) => number) => {
  const scoreDelta = selector(b) - selector(a);
  if (scoreDelta !== 0) return scoreDelta;
  return new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime();
};

export const sortByRecommendation = (files: AppFile[]) => [...files].sort((a, b) => compareByScore(a, b, (file) => file.recommendationScore));

export const sortByAdminPicks = (files: AppFile[]) =>
  [...files]
    .filter((file) => isAdminPick(file))
    .sort((a, b) => compareByScore(a, b, (file) => (file.isAdminPick ? file.recommendationScore + 5 : file.recommendationScore)));

export const sortByStudentUploads = (files: AppFile[]) =>
  [...files]
    .filter((file) => file.uploaderRole === 'student')
    .sort((a, b) => compareByScore(a, b, (file) => file.recommendationScore + (file.verificationStatus === 'verified' ? 8 : 0)));

export const sortByExamReadiness = (files: AppFile[]) => [...files].sort((a, b) => compareByScore(a, b, (file) => file.examScore));

export const sortByNightStudyPack = (files: AppFile[]) => [...files].sort((a, b) => compareByScore(a, b, (file) => file.nightScore));

export const formatSmartScore = (score: number) => `${Math.round(score)}/100`;

export const uploaderSourceCopy = (file: AppFile) => `${file.uploadedBy} · ${uploaderRoleHumanLabel(file.uploaderRole)}`;

export const sourceBadgeTone = (file: AppFile) => {
  if (file.uploaderRole === 'admin') return 'source-badge--admin';
  if (file.verificationStatus === 'verified') return 'source-badge--verified';
  return 'source-badge--student';
};

export const smartModeLabel = (mode: FileSmartMode) => (mode === 'exam' ? 'Exam Readiness' : 'Last Night Study Pack');

export const sourceTypeToRole = (sourceType: FileSourceType): UploaderRole => {
  if (sourceType === 'admin_upload') return 'admin';
  if (sourceType === 'faculty_upload') return 'faculty';
  if (sourceType === 'senior_upload') return 'senior';
  return 'student';
};

export const qualitySnapshot = (file: AppFile) => ({
  quality: formatSmartScore(file.qualityScore),
  trust: formatSmartScore(file.trustScore),
  recommendation: formatSmartScore(file.recommendationScore),
  exam: formatSmartScore(file.examScore),
  night: formatSmartScore(file.nightScore)
});

export const fileScoreBand = (score: number) => {
  if (score >= 85) return 'score-band--high';
  if (score >= 70) return 'score-band--mid';
  if (score >= 50) return 'score-band--good';
  return 'score-band--low';
};

export const trimText = (value: string, length = 120) => {
  if (value.length <= length) return value;
  return `${value.slice(0, Math.max(0, length - 1)).trimEnd()}…`;
};

export const sourceLabelForFilter = (filter: FileSourceFilter) => {
  if (filter === 'admin') return 'Admin uploads and verified picks';
  if (filter === 'student') return 'Student shared files and verified notes';
  return 'All upload sources';
};
