import ExcelJS from 'exceljs';
import puppeteer, { Browser } from 'puppeteer-core';
import { AppError } from '../middleware/errorHandler';
import { auctionService } from './auction.service';
import { findBrowserExecutable } from './documentGenerator';

async function launchReportBrowser(): Promise<Browser> {
  const localExecutable = findBrowserExecutable();
  if (localExecutable) {
    return puppeteer.launch({
      executablePath: localExecutable,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });
  }
  try {
    const chromium = (await import('@sparticuz/chromium')).default;
    const executablePath = await chromium.executablePath();
    if (!executablePath) throw new Error('Chromium executablePath returned empty.');
    return puppeteer.launch({
      args: [...chromium.args, '--no-sandbox', '--disable-setuid-sandbox'],
      executablePath,
      headless: true,
    });
  } catch (err) {
    throw new AppError(
      'PDF renderer is not available on this server environment.',
      503,
      'RENDERER_UNAVAILABLE'
    );
  }
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

class AuctionReportService {
  async generateAuctionExcelBuffer(): Promise<Buffer> {
    const [summary, players, bids] = await Promise.all([
      auctionService.getReportsSummary(),
      auctionService.getPlayers(),
      auctionService.getBids(5000),
    ]);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'BPL Season 10 Auction System';
    workbook.created = new Date();

    // Sheet 1: Sold Players
    const soldSheet = workbook.addWorksheet('Sold Players');
    soldSheet.columns = [
      { header: 'Reg No', key: 'registration_no', width: 16 },
      { header: 'Player Name', key: 'player_name', width: 26 },
      { header: 'Mobile', key: 'mobile', width: 15 },
      { header: 'Role', key: 'player_role', width: 16 },
      { header: 'Type', key: 'player_type', width: 12 },
      { header: 'Team', key: 'sold_team_name', width: 24 },
      { header: 'Base Price (₹)', key: 'base_price', width: 15 },
      { header: 'Sold Price (₹)', key: 'sold_price', width: 15 },
      { header: 'Sold At', key: 'sold_at', width: 22 },
    ];
    soldSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    soldSheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0F172A' },
    };
    soldSheet.views = [{ state: 'frozen', ySplit: 1 }];

    for (const p of players.filter((x) => x.auction_status === 'SOLD')) {
      soldSheet.addRow({
        registration_no: p.registration_no,
        player_name: p.player_name,
        mobile: p.mobile,
        player_role: p.player_role,
        player_type: p.player_type,
        sold_team_name: p.sold_team_name || '-',
        base_price: p.base_price,
        sold_price: p.sold_price || 0,
        sold_at: p.sold_at ? new Date(p.sold_at).toLocaleString('en-IN') : '-',
      });
    }

    // Sheet 2: Team Purses & Squad Summary
    const teamSheet = workbook.addWorksheet('Team Summary');
    teamSheet.columns = [
      { header: 'Team Code', key: 'team_code', width: 14 },
      { header: 'Team Name (Marathi)', key: 'team_name_marathi', width: 24 },
      { header: 'Team Name (English)', key: 'team_name_english', width: 24 },
      { header: 'Initial Purse (₹)', key: 'initial_purse', width: 18 },
      { header: 'Spent Amount (₹)', key: 'spent_amount', width: 18 },
      { header: 'Remaining Purse (₹)', key: 'remaining_purse', width: 20 },
      { header: 'Players Bought', key: 'players_bought', width: 15 },
      { header: 'Players Remaining', key: 'players_remaining', width: 18 },
      { header: 'Highest Purchase (₹)', key: 'highest_purchase', width: 20 },
      { header: 'Average Purchase (₹)', key: 'average_purchase', width: 20 },
    ];
    teamSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    teamSheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E3A8A' },
    };
    teamSheet.views = [{ state: 'frozen', ySplit: 1 }];

    for (const t of summary.teamSummary) {
      teamSheet.addRow({
        team_code: t.team_code,
        team_name_marathi: t.team_name_marathi,
        team_name_english: t.team_name_english,
        initial_purse: t.initial_purse,
        spent_amount: t.spent_amount,
        remaining_purse: t.remaining_purse,
        players_bought: t.players_bought,
        players_remaining: t.players_remaining,
        highest_purchase: t.highest_purchase,
        average_purchase: t.average_purchase,
      });
    }

    // Sheet 3: Unsold Players
    const unsoldSheet = workbook.addWorksheet('Unsold Players');
    unsoldSheet.columns = [
      { header: 'Reg No', key: 'registration_no', width: 16 },
      { header: 'Player Name', key: 'player_name', width: 26 },
      { header: 'Mobile', key: 'mobile', width: 15 },
      { header: 'Role', key: 'player_role', width: 16 },
      { header: 'Type', key: 'player_type', width: 12 },
      { header: 'Base Price (₹)', key: 'base_price', width: 15 },
    ];
    unsoldSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    unsoldSheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF7C2D12' },
    };
    for (const p of players.filter((x) => x.auction_status === 'UNSOLD')) {
      unsoldSheet.addRow({
        registration_no: p.registration_no,
        player_name: p.player_name,
        mobile: p.mobile,
        player_role: p.player_role,
        player_type: p.player_type,
        base_price: p.base_price,
      });
    }

    // Sheet 4: Bid History
    const bidSheet = workbook.addWorksheet('Bid History');
    bidSheet.columns = [
      { header: 'Bid ID', key: 'id', width: 10 },
      { header: 'Reg No', key: 'registration_no', width: 16 },
      { header: 'Player Name', key: 'player_name', width: 24 },
      { header: 'Round', key: 'round_name', width: 20 },
      { header: 'Team', key: 'team_name', width: 22 },
      { header: 'Bid Amount (₹)', key: 'bid_amount', width: 16 },
      { header: 'Winning Bid', key: 'is_winning_bid', width: 14 },
      { header: 'Bidder', key: 'bidder_label', width: 22 },
      { header: 'Bid Time', key: 'bid_time', width: 22 },
    ];
    bidSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    bidSheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF064E3B' },
    };
    for (const b of bids) {
      bidSheet.addRow({
        id: b.id,
        registration_no: b.registration_no,
        player_name: b.player_name,
        round_name: b.round_name,
        team_name: b.team_name,
        bid_amount: b.bid_amount,
        is_winning_bid: b.is_winning_bid ? 'YES' : 'NO',
        bidder_label: b.bidder_label || 'Admin',
        bid_time: new Date(b.bid_time).toLocaleString('en-IN'),
      });
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  async generateAuctionCsv(type: 'players' | 'bids' | 'teams' = 'players'): Promise<string> {
    if (type === 'bids') {
      const bids = await auctionService.getBids(5000);
      const header = ['Bid ID', 'Reg No', 'Player Name', 'Round', 'Team', 'Bid Amount', 'Winning', 'Bidder', 'Time'];
      const rows = bids.map((b) =>
        [
          b.id,
          b.registration_no,
          b.player_name,
          b.round_name,
          b.team_name,
          b.bid_amount,
          b.is_winning_bid ? 'YES' : 'NO',
          b.bidder_label || 'Admin',
          new Date(b.bid_time).toISOString(),
        ]
          .map(escapeCsvCell)
          .join(',')
      );
      return '\uFEFF' + [header.join(','), ...rows].join('\r\n');
    }

    if (type === 'teams') {
      const { teams } = await auctionService.getTeamSquads();
      const header = ['Team Code', 'Team Marathi', 'Team English', 'Initial Purse', 'Spent', 'Remaining', 'Players Bought', 'Players Remaining'];
      const rows = teams.map((t) =>
        [
          t.team_code,
          t.team_name_marathi,
          t.team_name_english,
          t.initial_purse,
          t.spent_amount,
          t.remaining_purse,
          t.players_bought,
          t.players_remaining,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
      return '\uFEFF' + [header.join(','), ...rows].join('\r\n');
    }

    const players = await auctionService.getPlayers();
    const header = ['Reg No', 'Player Name', 'Mobile', 'Role', 'Type', 'Status', 'Base Price', 'Sold Price', 'Sold Team'];
    const rows = players.map((p) =>
      [
        p.registration_no,
        p.player_name,
        p.mobile,
        p.player_role,
        p.player_type,
        p.auction_status,
        p.base_price,
        p.sold_price ?? '',
        p.sold_team_name ?? '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    return '\uFEFF' + [header.join(','), ...rows].join('\r\n');
  }

  async generateAuctionReportPdfBuffer(teamId?: number): Promise<Buffer> {
    const [summary, squads] = await Promise.all([
      auctionService.getReportsSummary(),
      auctionService.getTeamSquads(),
    ]);

    const filteredTeams = teamId
      ? squads.teams.filter((t) => t.team_id === teamId)
      : squads.teams;

    const html = `<!doctype html>
<html lang="mr">
<head>
<meta charset="utf-8" />
<title>BPL Season 10 Auction Report</title>
<style>
  @page { size: A4 portrait; margin: 14mm; }
  body { font-family: 'Noto Sans Devanagari', Arial, sans-serif; color: #0f172a; margin: 0; font-size: 11px; }
  .header { background: #0f172a; color: #f8fafc; padding: 16px 20px; border-bottom: 4px solid #eab308; border-radius: 6px; margin-bottom: 14px; }
  .header h1 { margin: 0; font-size: 20px; color: #facc15; }
  .header p { margin: 4px 0 0; font-size: 12px; color: #e2e8f0; }
  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; }
  .stat { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; background: #f8fafc; }
  .stat .label { font-size: 9px; color: #475569; text-transform: uppercase; }
  .stat .value { font-size: 15px; font-weight: 700; color: #0f172a; margin-top: 2px; }
  .team-block { border: 1px solid #cbd5e1; border-radius: 6px; margin-bottom: 14px; page-break-inside: avoid; overflow: hidden; }
  .team-head { background: #1e293b; color: #ffffff; padding: 8px 12px; display: flex; justify-content: space-between; font-weight: 700; font-size: 12px; }
  .team-meta { background: #f1f5f9; padding: 6px 12px; font-size: 10px; color: #334155; display: flex; gap: 16px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border-top: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; }
  th { background: #f8fafc; font-weight: 700; font-size: 10px; color: #334155; }
  .right { text-align: right; }
</style>
</head>
<body>
  <div class="header">
    <h1>BPL SEASON 10 — बेलवाडी प्रीमियर लीग</h1>
    <p>${teamId ? 'Team Squad & Purse Report' : 'Official Player Auction Complete Report'} • Generated ${new Date().toLocaleString('en-IN')}</p>
  </div>

  ${
    !teamId
      ? `<div class="stats">
    <div class="stat"><div class="label">Total Players</div><div class="value">${summary.progress.overallTotal}</div></div>
    <div class="stat"><div class="label">Sold / Unsold</div><div class="value">${summary.progress.overallSold} / ${summary.progress.overallUnsold}</div></div>
    <div class="stat"><div class="label">Total Spent</div><div class="value">₹${summary.progress.totalSpent.toLocaleString('en-IN')}</div></div>
    <div class="stat"><div class="label">Average Sold Price</div><div class="value">₹${summary.avgSoldPrice.toLocaleString('en-IN')}</div></div>
  </div>`
      : ''
  }

  ${filteredTeams
    .map(
      (team) => `
    <div class="team-block">
      <div class="team-head">
        <span>${escapeHtml(team.team_name_marathi)} (${escapeHtml(team.team_name_english)})</span>
        <span>Players: ${team.players_bought} | Remaining: ₹${team.remaining_purse.toLocaleString('en-IN')}</span>
      </div>
      <div class="team-meta">
        <span>Initial Purse: ₹${team.initial_purse.toLocaleString('en-IN')}</span>
        <span>Spent: ₹${team.spent_amount.toLocaleString('en-IN')}</span>
        <span>Highest Buy: ₹${team.highest_purchase.toLocaleString('en-IN')}</span>
        <span>Avg Buy: ₹${team.average_purchase.toLocaleString('en-IN')}</span>
      </div>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Reg No</th>
            <th>Player Name</th>
            <th>Role</th>
            <th>Type</th>
            <th class="right">Base Price</th>
            <th class="right">Sold Price</th>
          </tr>
        </thead>
        <tbody>
          ${
            team.squad.length === 0
              ? `<tr><td colspan="7" style="text-align:center;color:#64748b;">No players bought yet.</td></tr>`
              : team.squad
                  .map(
                    (p, idx) => `
            <tr>
              <td>${idx + 1}</td>
              <td>${escapeHtml(p.registration_no)}</td>
              <td><strong>${escapeHtml(p.player_name)}</strong></td>
              <td>${escapeHtml(p.player_role)}</td>
              <td>${escapeHtml(p.player_type)}</td>
              <td class="right">₹${p.base_price.toLocaleString('en-IN')}</td>
              <td class="right"><strong>₹${(p.sold_price || 0).toLocaleString('en-IN')}</strong></td>
            </tr>`
                  )
                  .join('')
          }
        </tbody>
      </table>
    </div>`
    )
    .join('')}
</body>
</html>`;

    const browser = await launchReportBrowser();
    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'load' });
      const pdf = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '10mm', right: '10mm', bottom: '10mm', left: '10mm' },
      });
      return Buffer.from(pdf);
    } finally {
      await browser.close();
    }
  }
}

export const auctionReportService = new AuctionReportService();
