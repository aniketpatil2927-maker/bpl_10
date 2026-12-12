import fs from 'fs';
import puppeteer, { Browser } from 'puppeteer-core';
import { AppError } from '../middleware/errorHandler';
import { BplSettings, Registration, Team } from '../models/types';
import { renderAdminReportHtml, ReportSummaryData } from '../templates/bplReportTemplate';
import { renderBplSeason10DocumentHtml } from '../templates/bplSeason10Template';
import { logger } from '../utils/logger';
import { documentStorage } from './storage/LocalStorageService';

export function findBrowserExecutable(): string | null {
  const candidates = [
    process.env.CHROME_EXECUTABLE_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean) as string[];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

async function launchBrowser(): Promise<Browser> {
  const localExecutable = findBrowserExecutable();
  if (localExecutable) {
    return puppeteer.launch({
      executablePath: localExecutable,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });
  }

  // Cloud/Render Linux fallback using bundled @sparticuz/chromium
  try {
    const chromium = (await import('@sparticuz/chromium')).default;
    const executablePath = await chromium.executablePath();
    if (!executablePath) {
      throw new Error('Chromium executablePath returned empty.');
    }

    return puppeteer.launch({
      args: [...chromium.args, '--no-sandbox', '--disable-setuid-sandbox'],
      executablePath,
      headless: true,
    });
  } catch (err) {
    logger.error('Failed to launch Chromium for document generation', err);
    throw new AppError(
      'PDF/PNG renderer is not available on this server environment. Please use HTML preview/print.',
      503,
      'RENDERER_UNAVAILABLE'
    );
  }
}

export interface GeneratedDocumentResult {
  pdfPath: string;
  imagePath: string;
  pdfFilename: string;
  imageFilename: string;
  ephemeral: boolean;
}

export function renderRegistrationDocumentHtml(params: {
  registration: Registration;
  teams: Team[];
  settings: BplSettings;
}): string {
  return renderBplSeason10DocumentHtml(params);
}

export async function generateRegistrationDocuments(params: {
  registration: Registration;
  teams: Team[];
  settings: BplSettings;
}): Promise<GeneratedDocumentResult> {
  const safeRegNo = params.registration.registration_no.replace(/[^A-Za-z0-9-_]/g, '');
  const pdfFilename = `${safeRegNo}.pdf`;
  const imageFilename = `${safeRegNo}.png`;

  const html = renderBplSeason10DocumentHtml(params);
  const browser = await launchBrowser();

  try {
    const page = await browser.newPage();
    await page.setViewport({
      width: 794,
      height: 1123,
      deviceScaleFactor: 2,
    });

    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);

    const pdfUint8 = await page.pdf({
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      margin: {
        top: '7mm',
        right: '7mm',
        bottom: '7mm',
        left: '7mm',
      },
    });

    const pngUint8 = await page.screenshot({
      type: 'png',
      fullPage: true,
    });

    await documentStorage.saveFile(pdfFilename, Buffer.from(pdfUint8));
    await documentStorage.saveFile(imageFilename, Buffer.from(pngUint8));

    logger.info('Document generation completed', {
      registrationNo: params.registration.registration_no,
      ephemeral: documentStorage.isEphemeral,
    });

    return {
      pdfPath: pdfFilename,
      imagePath: imageFilename,
      pdfFilename,
      imageFilename,
      ephemeral: documentStorage.isEphemeral,
    };
  } finally {
    await browser.close();
  }
}

export async function generateAdminReportPdfBuffer(data: ReportSummaryData): Promise<Buffer> {
  const html = renderAdminReportHtml(data);
  const browser = await launchBrowser();

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);

    const pdfUint8 = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '10mm',
        right: '10mm',
        bottom: '10mm',
        left: '10mm',
      },
    });

    return Buffer.from(pdfUint8);
  } finally {
    await browser.close();
  }
}
