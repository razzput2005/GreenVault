import type { AppFile, StoredUser } from '../types';

const svgAvatar = (seed: string, background: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <rect width="120" height="120" rx="24" fill="${background}" />
      <circle cx="60" cy="46" r="22" fill="rgba(255,255,255,0.2)" />
      <path d="M24 98c7-18 24-26 36-26s29 8 36 26" fill="rgba(255,255,255,0.2)" />
      <text x="50%" y="56%" dominant-baseline="middle" text-anchor="middle" font-size="34" font-family="Georgia, serif" fill="#ffffff">${seed}</text>
    </svg>
  `)}`;

export const defaultAvatar = svgAvatar('GV', '#5d8f69');

export const adminSeedUser: StoredUser = {
  id: 'user-admin',
  name: 'Kavita Diva',
  email: 'kavitadiva741@gmail.com',
  password: 'Kavita@2005',
  role: 'admin',
  education: 'B.A. Student',
  hobbies: ['Photography', 'Reading', 'Creative work'],
  bio: 'Administrator account for managing secure files, profile settings, and shared content.',
  avatar: svgAvatar('KD', '#4a7c59')
};

export const seedUsers: StoredUser[] = [
  adminSeedUser,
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

export const seedFiles: AppFile[] = [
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

export const defaultContact: string[] = [
  'kavitadiva741@gmail.com',
  '+91 98765 43210',
  'Kolkata, India'
];


