export type DuplicateViewMode = 'folder' | 'user-folder';

export type ImageSource = 'GCS' | 'AWS';

export interface DuplicateDashboardUser {
  id: string;
  name: string;
}

export interface DuplicateDashboardFilter {
  clientId: number;
  userId: string | null;
  folderName: string | null;
  source: ImageSource | 'ALL';
}

export interface OpsFolderEmbeddingRecord {
  id: string;
  clientId: number;
  folderName: string;
  bucketName: string;
  imageName: string;
  pHash: string;
  source: ImageSource;
  createdAt: string;
  uploadDate?: string | null;
  CFRNo?: string | null;
  GBONo?: string | null;
  APMLId?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  group?: string | null;
  uploadedByUserId: string;
}

export interface FolderDuplicateGroup {
  folderName: string;
  duplicateCount: number;
  duplicateHashCount: number;
  totalImages: number;
}

export interface UserFolderDuplicateGroup {
  userId: string;
  userName: string;
  totalDuplicateCount: number;
  folders: FolderDuplicateGroup[];
}

export interface DuplicateSelection {
  folderName: string;
  duplicateCount: number;
  userId?: string;
  userName?: string;
}

export interface SelectOption {
  label: string;
  value: string;
}
