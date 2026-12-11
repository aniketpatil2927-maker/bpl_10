import ExcelJS from 'exceljs';
import { PlayerAvailability, PlayerRole, Registration } from '../models/types';

function formatRoleLabel(role: PlayerRole): string {
  switch (role) {
    case 'batsman':
      return 'फलंदाज (Batsman)';
    case 'bowler':
      return 'गोलंदाज (Bowler)';
    case 'all_rounder':
      return 'अष्टपैलू (All-Rounder)';
    case 'wk':
      return 'यष्टीरक्षक (WK)';
    default:
      return role;
  }
}

function formatAvailabilityLabel(avail: PlayerAvailability): string {
  switch (avail) {
    case 'feb_28':
      return '२८ फेब्रुवारी २०२७';
    case 'mar_1':
      return '१ मार्च २०२७';
    case 'both':
      return 'दोन्ही दिवस उपलब्ध';
    default:
      return avail;
  }
}

export async function buildRegistrationsExcelBuffer(
  registrations: Registration[]
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'BPL Season 10 Player Registration System';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('BPL Season 10 Players', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  sheet.columns = [
    { header: 'Registration No.', key: 'registration_no', width: 17 },
    { header: 'Player Name', key: 'player_name', width: 26 },
    { header: 'Mobile (WhatsApp)', key: 'mobile', width: 17 },
    { header: 'Alternate Mobile', key: 'alternate_mobile', width: 17 },
    { header: 'Player Role', key: 'player_role', width: 22 },
    { header: 'Jersey Name', key: 'jersey_name', width: 18 },
    { header: 'Jersey No.', key: 'jersey_number', width: 12 },
    { header: 'Jersey Size', key: 'jersey_size', width: 15 },
    { header: 'Track Pant Size', key: 'track_pant_size', width: 15 },
    { header: 'BPL Experience', key: 'bpl_experience', width: 22 },
    { header: 'Availability', key: 'availability', width: 22 },
    { header: 'Status', key: 'status', width: 13 },
    { header: 'Assigned Team', key: 'assigned_team_name', width: 22 },
    { header: 'Fee ₹250 Paid', key: 'fee_paid', width: 14 },
    { header: 'Deposit ₹100 Paid', key: 'deposit_paid', width: 16 },
    { header: 'Kit Issued', key: 'kit_issued', width: 12 },
    { header: 'Submitted Date', key: 'submitted_at', width: 21 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFDE047' }, size: 11 };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0F274A' },
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'left' };
  headerRow.height = 25;

  for (const reg of registrations) {
    const jerseySizeDisplay =
      reg.jersey_size === 'other' && reg.jersey_size_other
        ? `Other (${reg.jersey_size_other})`
        : reg.jersey_size;

    const row = sheet.addRow({
      registration_no: reg.registration_no,
      player_name: reg.player_name,
      mobile: reg.mobile,
      alternate_mobile: reg.alternate_mobile || '—',
      player_role: formatRoleLabel(reg.player_role),
      jersey_name: reg.jersey_name,
      jersey_number: reg.jersey_number,
      jersey_size: jerseySizeDisplay,
      track_pant_size: reg.track_pant_size,
      bpl_experience: reg.bpl_experience,
      availability: formatAvailabilityLabel(reg.availability),
      status: reg.status.toUpperCase(),
      assigned_team_name: reg.assigned_team_name || '—',
      fee_paid: reg.fee_paid ? 'Yes' : 'No',
      deposit_paid: reg.deposit_paid ? 'Yes' : 'No',
      kit_issued: reg.kit_issued ? 'Yes' : 'No',
      submitted_at: new Date(reg.submitted_at),
    });

    row.getCell('submitted_at').numFmt = 'dd/mm/yyyy hh:mm';
    row.alignment = { vertical: 'middle', wrapText: true };
  }

  sheet.autoFilter = {
    from: 'A1',
    to: `Q${Math.max(registrations.length + 1, 1)}`,
  };

  sheet.eachRow((row) => {
    row.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
    });
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
