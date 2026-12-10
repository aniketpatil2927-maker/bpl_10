import fs from 'fs';
import os from 'os';
import path from 'path';
import { DocumentStorageService, StorageSaveResult } from './StorageService';

/**
 * Temporary local/ephemeral filesystem storage for generated BPL documents.
 * NOTE: On Render's standard web service filesystem, files stored locally do NOT
 * persist across deploys/restarts. Replace with CloudStorageService (S3/R2)
 * in the permanent storage phase.
 */
export class LocalStorageService implements DocumentStorageService {
  readonly isEphemeral = true;
  private readonly baseDir: string;

  constructor(customDir?: string) {
    this.baseDir =
      customDir ||
      (process.env.NODE_ENV === 'production'
        ? path.join(os.tmpdir(), 'bpl10-documents')
        : path.resolve(process.cwd(), 'storage', 'documents'));
  }

  private ensureDir(): void {
    if (!fs.existsSync(this.baseDir)) {
      fs.mkdirSync(this.baseDir, { recursive: true });
    }
  }

  getFilePath(filename: string): string {
    const safeName = path.basename(filename);
    return path.join(this.baseDir, safeName);
  }

  async saveFile(filename: string, data: Buffer): Promise<StorageSaveResult> {
    this.ensureDir();
    const fullPath = this.getFilePath(filename);
    await fs.promises.writeFile(fullPath, data);
    return {
      key: path.basename(filename),
      location: fullPath,
      ephemeral: this.isEphemeral,
    };
  }

  async exists(filename: string): Promise<boolean> {
    const fullPath = this.getFilePath(filename);
    return fs.existsSync(fullPath);
  }

  async deleteFile(filename: string): Promise<void> {
    const fullPath = this.getFilePath(filename);
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath);
    }
  }
}

export const documentStorage: DocumentStorageService = new LocalStorageService();
