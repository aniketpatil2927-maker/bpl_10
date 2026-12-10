import fs from 'fs';
import path from 'path';
import puppeteer, { Browser } from 'puppeteer-core';
import { env } from '../config/env';
import { BplSettings, Registration, Team } from '../models/types';
import { renderBplSeason10DocumentHtml } from '../templates/bplSeason10Template';
import { renderAdminReportHtml, ReportSummaryData } from '../templates/bplReportTemplate';

function findBrowserExecutable(): string {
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

  throw new Error(
    'No Chrome/Edge executable found for document generation. Set CHROME_EXECUTABLE_PATH in .env.'
  );
}

async function launchBrowser(): Promise<Browser> {
  const executablePath = findBrowserExecutable();
  return puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
}

export interface GeneratedDocumentResult {
  pdfPath: string;
  imagePath: string;
  pdfFilename: string;
  imageFilename: string;
}

export async function generateRegistrationDocuments(params: {
  registration: Registration;
  teams: Team[];
  settings: BplSettings;
}): Promise<GeneratedDocumentResult> {
  fs.mkdirSync(env.storageDir, { recursive: true });

  const safeRegNo = params.registration.registration_no.replace(/[^A-Za-z0-9-_]/g, '');
  const pdfFilename = `${safeRegNo}.pdf`;
  const imageFilename = `${safeRegNo}.png`;
  const pdfFullPath = path.join(env.storageDir, pdfFilename);
  const imageFullPath = path.join(env.storageDir, imageFilename);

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

    // Generate A4 Portrait Print-Ready PDF
    await page.pdf({
      path: pdfFullPath,
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      margin: {
        top: '8mm',
        right: '8mm',
        bottom: '8mm',
        left: '8mm',
      },
    });

    // Generate High-Resolution PNG Preview
    await page.screenshot({
      path: imageFullPath,
      type: 'png',
      fullPage: true,
    });

    return {
      pdfPath: pdfFilename,
      imagePath: imageFilename,
      pdfFilename,
      imageFilename,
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
        top: '12mm',
        right: '12mm',
        bottom: '12mm',
        left: '12mm',
      },
    });

    return Buffer.from(pdfUint8);
  } finally {
    await browser.close();
  }
}
