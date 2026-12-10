export interface StorageSaveResult {
  key: string;
  location: string;
  ephemeral: boolean;
}

export interface DocumentStorageService {
  readonly isEphemeral: boolean;
  saveFile(filename: string, data: Buffer): Promise<StorageSaveResult>;
  getFilePath(filename: string): string;
  exists(filename: string): Promise<boolean>;
  deleteFile(filename: string): Promise<void>;
}
