import type {
  Announcement,
  AnnouncementComment,
  AppNotification,
  BranchName,
  CelebrationGreeting,
  CelebrationItem,
  CompanyInfo,
  DocumentItem,
  FileParts,
} from '../types';

export type Session =
  | { role: 'admin'; email: string }
  | { role: 'branch'; branch: BranchName };

export interface Collections {
  announcements: Announcement;
  documents: DocumentItem;
  celebrations: CelebrationItem;
  notifications: AppNotification;
}
export type CollectionName = keyof Collections;

export interface Backend {
  onSession(cb: (session: Session | null) => void): () => void;
  loginBranch(branch: BranchName, code: string): Promise<void>;
  loginAdmin(email: string, password: string): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;
  changePassword(current: string, next: string): Promise<void>;
  logout(): Promise<void>;

  subscribe<K extends CollectionName>(
    name: K,
    session: Session,
    onData: (items: Collections[K][]) => void,
    onError: () => void
  ): () => void;
  subscribeCompany(onData: (info: CompanyInfo) => void): () => void;

  save<K extends CollectionName>(name: K, item: Partial<Collections[K]> & { id: string }): Promise<void>;
  remove(name: CollectionName, id: string): Promise<void>;
  saveCompany(info: CompanyInfo): Promise<void>;

  like(announcementId: string, delta: 1 | -1): Promise<void>;
  comment(announcementId: string, comment: AnnouncementComment): Promise<void>;
  greet(celebrationId: string, greeting: CelebrationGreeting): Promise<void>;
  countDownload(documentId: string): Promise<void>;

  uploadFile(documentId: string, file: File, onProgress: (fraction: number) => void): Promise<FileParts>;
  removeFile(documentId: string, parts: FileParts): Promise<void>;
  loadFile(doc: DocumentItem): Promise<Blob>;
}

/** Error con un mensaje que se le puede mostrar tal cual a la persona. */
export class UserError extends Error {}
