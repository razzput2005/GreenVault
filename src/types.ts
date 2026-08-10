export type Role = 'admin' | 'user';

export type UploaderRole = 'admin' | 'student' | 'faculty' | 'senior';

export type FileSourceType = 'admin_upload' | 'student_upload' | 'faculty_upload' | 'senior_upload';

export type FileVerificationStatus = 'unverified' | 'reviewed' | 'recommended' | 'verified';

export type FileAction = 'download' | 'like' | 'report' | 'review';

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  education: string;
  hobbies: string[];
  bio: string;
  avatar?: string;
};

export type StoredUser = User & {
  password: string;
};

export type AppFile = {
  id: string;
  title: string;
  description: string;
  category: string;
  fileName: string;
  sizeLabel: string;
  uploadDate: string;
  sizeBytes: number;
  uploaderId: string;
  uploaderRole: UploaderRole;
  sourceType: FileSourceType;
  verificationStatus: FileVerificationStatus;
  verifiedById?: string | null;
  verifiedByName?: string | null;
  verifiedAt?: string | null;
  uploadedBy: string;
  downloadUrl: string;
  downloadCount: number;
  likeCount: number;
  reviewCount: number;
  reportCount: number;
  ratingTotal: number;
  ratingCount: number;
  averageRating: number;
  qualityScore: number;
  trustScore: number;
  recommendationScore: number;
  examScore: number;
  nightScore: number;
  isAdminPick: boolean;
};

export type Credentials = {
  email: string;
  password: string;
};

export type RegisterPayload = Credentials & {
  name: string;
  education: string;
  hobbies: string;
  bio: string;
};

export type UploadPayload = {
  title: string;
  description: string;
  category: string;
  file: File;
};

export type ContactForm = {
  name: string;
  email: string;
  message: string;
};
